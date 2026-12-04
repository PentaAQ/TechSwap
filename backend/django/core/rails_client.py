"""HTTP client for syncing seller reputation with the Rails identity service.

Patrones de resiliencia (paso 4):

- Timeouts separados: 0,5 s para conectar y 1,5 s para leer (antes, 5 s en total).
- Reintentos con backoff exponencial + full jitter, SOLO ante errores
  transitorios (red, timeout, 502/503/504) y con un presupuesto total de 3 s.
  Es seguro reintentar porque cada evento viaja con un ``eventId`` estable y
  Rails ignora los duplicados (tabla reputation_events).
- Circuit breaker (cerrado → abierto → semiabierto): tras 3 fallos seguidos deja
  de llamar a Rails durante 15 s; luego deja pasar UNA llamada de prueba. El
  estado vive en cada proceso (cada worker de gunicorn se protege solo).

Los eventos no se envían directamente desde las vistas: pasan por el outbox
transaccional (core/outbox.py), que reintenta los pendientes.
"""
from __future__ import annotations

import http.client
import json
import logging
import random
import threading
import time
from dataclasses import dataclass
from typing import Any
from urllib.parse import quote, urlsplit

from django.conf import settings
from prometheus_client import Counter, Gauge

logger = logging.getLogger(__name__)

CONNECT_TIMEOUT = 0.5      # s para establecer la conexión TCP
READ_TIMEOUT = 1.5         # s de espera de la respuesta
MAX_ATTEMPTS = 3           # 1 intento + 2 reintentos
BACKOFF_BASE = 0.2         # s; espera = random(0, min(CAP, BASE * 2^n))
BACKOFF_CAP = 1.0
TOTAL_BUDGET = 3.0         # s máximos por llamada lógica (incluye reintentos)
RETRYABLE_STATUS = {502, 503, 504}

BREAKER_FAILURE_THRESHOLD = 3
BREAKER_OPEN_SECONDS = 15.0

# ---------------------------------------------------------------------------
# Métricas
# ---------------------------------------------------------------------------
CLOSED, HALF_OPEN, OPEN = 0, 1, 2
STATE_NAMES = {CLOSED: "cerrado", HALF_OPEN: "semiabierto", OPEN: "abierto"}

BREAKER_STATE = Gauge(
    "techswap_rails_circuit_state",
    "Estado del circuit breaker hacia Rails: 0 cerrado, 1 semiabierto, 2 abierto.",
    multiprocess_mode="livemax",  # con varios workers se muestra el peor estado
)
BREAKER_OPENS = Counter(
    "techswap_rails_circuit_opens",
    "Veces que el circuit breaker hacia Rails pasó a abierto.",
)
RAILS_CALLS = Counter(
    "techswap_rails_calls",
    "Intentos de llamada a Rails por resultado.",
    ["result"],  # ok | error | retry | short_circuit | rejected
)


# ---------------------------------------------------------------------------
# Circuit breaker
# ---------------------------------------------------------------------------
class CircuitBreaker:
    def __init__(self, threshold: int, open_seconds: float) -> None:
        self.threshold = threshold
        self.open_seconds = open_seconds
        self._lock = threading.Lock()
        self._state = CLOSED
        self._failures = 0
        self._opened_at = 0.0
        self._probe_in_flight = False
        BREAKER_STATE.set(CLOSED)

    @property
    def state(self) -> int:
        return self._state

    def _set(self, state: int) -> None:
        if state != self._state:
            logger.warning(
                "Circuit breaker Rails: %s → %s", STATE_NAMES[self._state], STATE_NAMES[state]
            )
        self._state = state
        BREAKER_STATE.set(state)

    def allow(self) -> bool:
        """¿Se puede llamar a Rails ahora?"""
        with self._lock:
            if self._state == CLOSED:
                return True
            if self._state == OPEN:
                if time.monotonic() - self._opened_at < self.open_seconds:
                    return False
                self._set(HALF_OPEN)
            # Semiabierto: una sola llamada de prueba a la vez.
            if self._probe_in_flight:
                return False
            self._probe_in_flight = True
            return True

    def record_success(self) -> None:
        with self._lock:
            self._failures = 0
            self._probe_in_flight = False
            self._set(CLOSED)

    def record_failure(self) -> None:
        with self._lock:
            self._probe_in_flight = False
            if self._state == HALF_OPEN:
                self._open()
                return
            self._failures += 1
            if self._state == CLOSED and self._failures >= self.threshold:
                self._open()

    def _open(self) -> None:
        self._opened_at = time.monotonic()
        self._failures = 0
        BREAKER_OPENS.inc()
        self._set(OPEN)


breaker = CircuitBreaker(BREAKER_FAILURE_THRESHOLD, BREAKER_OPEN_SECONDS)


# ---------------------------------------------------------------------------
# Llamada HTTP con timeouts + reintentos
# ---------------------------------------------------------------------------
@dataclass
class RailsResult:
    ok: bool
    data: dict[str, Any] | None = None
    error: str = ""
    retryable: bool = True      # False = Rails respondió con un error definitivo (4xx)
    short_circuited: bool = False


class _TransientError(Exception):
    pass


def _request_once(method: str, path: str, body: bytes) -> tuple[int, bytes]:
    base = urlsplit(settings.RAILS_URL)
    conn_cls = http.client.HTTPSConnection if base.scheme == "https" else http.client.HTTPConnection
    conn = conn_cls(base.hostname, base.port, timeout=CONNECT_TIMEOUT)
    try:
        conn.connect()                     # timeout de conexión
        conn.sock.settimeout(READ_TIMEOUT)  # timeout de lectura
        conn.request(
            method,
            f"{base.path.rstrip('/')}{path}",
            body=body,
            headers={
                "Content-Type": "application/json",
                "X-TechSwap-Internal": settings.INTERNAL_API_SECRET,
            },
        )
        res = conn.getresponse()
        return res.status, res.read()
    except (OSError, http.client.HTTPException) as exc:  # incluye timeouts y conexión rechazada
        raise _TransientError(f"{exc.__class__.__name__}: {exc}") from exc
    finally:
        conn.close()


def _backoff(attempt: int) -> float:
    """Full jitter: espera aleatoria entre 0 y BASE·2^n (con tope)."""
    return random.uniform(0, min(BACKOFF_CAP, BACKOFF_BASE * (2 ** attempt)))


def send_reputation_event(username: str, payload: dict[str, Any], event_id: str) -> RailsResult:
    """PATCH /api/v1/users/<username>/reputation con eventId (idempotente en Rails)."""
    path = f"/api/v1/users/{quote(username, safe='')}/reputation"
    body = json.dumps({**payload, "eventId": event_id}).encode("utf-8")
    deadline = time.monotonic() + TOTAL_BUDGET
    last_error = ""

    for attempt in range(MAX_ATTEMPTS):
        if not breaker.allow():
            RAILS_CALLS.labels("short_circuit").inc()
            return RailsResult(ok=False, error="circuit breaker abierto", short_circuited=True)
        try:
            status, raw = _request_once("PATCH", path, body)
        except _TransientError as exc:
            breaker.record_failure()
            last_error = str(exc)
        else:
            if status in RETRYABLE_STATUS:
                breaker.record_failure()
                last_error = f"HTTP {status}"
            elif 200 <= status < 300:
                breaker.record_success()
                RAILS_CALLS.labels("ok").inc()
                try:
                    return RailsResult(ok=True, data=json.loads(raw.decode("utf-8")))
                except json.JSONDecodeError:
                    return RailsResult(ok=True, data=None)
            else:
                # 4xx: Rails respondió y rechazó el evento (definitivo).
                # 500: error de Rails; cuenta como fallo, pero no se reintenta aquí
                # (el outbox lo volverá a intentar más tarde).
                if status >= 500:
                    breaker.record_failure()
                else:
                    breaker.record_success()
                RAILS_CALLS.labels("rejected").inc()
                return RailsResult(ok=False, error=f"HTTP {status}", retryable=status >= 500)

        RAILS_CALLS.labels("error").inc()
        wait = _backoff(attempt)
        if attempt + 1 >= MAX_ATTEMPTS or time.monotonic() + wait >= deadline:
            break
        RAILS_CALLS.labels("retry").inc()
        time.sleep(wait)

    logger.warning("Rails no disponible para %s (%s): %s", event_id, username, last_error)
    return RailsResult(ok=False, error=last_error)


# ---------------------------------------------------------------------------
# Payloads de eventos y sincronización del vendedor
# ---------------------------------------------------------------------------
def review_payload(*, rating: int, performance: int, accuracy: int) -> dict[str, Any]:
    return {
        "event": "review",
        "rating": rating,
        "performanceScore": performance,
        "accuracyScore": accuracy,
    }


def sale_completed_payload() -> dict[str, Any]:
    return {"event": "sale_completed"}


def refund_payload() -> dict[str, Any]:
    return {"event": "refund"}


def seller_meta_from_rails(payload: dict[str, Any], username: str) -> dict[str, Any] | None:
    reputation = payload.get("reputation")
    if not reputation:
        return None
    return {
        "id": payload.get("id", ""),
        "username": payload.get("username", username),
        "avatarUrl": payload.get("avatarUrl", ""),
        "trustBadges": payload.get("trustBadges", []),
        "fulfillmentRatePct": reputation["fulfillmentRatePct"],
        "cancellationRatePct": reputation["cancellationRatePct"],
        "technicalTrustScore": reputation["technicalTrustScore"],
        "totalSales": reputation["totalSales"],
        "memberSince": payload.get("memberSince", ""),
    }


def sync_seller_meta_on_products(username: str, seller_meta: dict[str, Any]) -> None:
    from core.cache import bump_products_version
    from products.models import Product

    Product.objects.filter(seller_username=username).update(seller_meta=seller_meta)
    bump_products_version()  # el vendedor se muestra en el catálogo
