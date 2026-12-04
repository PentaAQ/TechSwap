"""Outbox transaccional: eventos de reputación Django → Rails.

1. ``enqueue_reputation_event`` guarda el evento como *pending* DENTRO del mismo
   ``transaction.atomic()`` que el cambio de negocio (venta, reembolso, reseña).
   O se guardan los dos, o ninguno: nunca hay una venta sin su evento.
2. Tras el commit (``on_commit``) se intenta enviar de inmediato con el cliente
   resiliente (timeouts, reintentos, circuit breaker). Si funciona → *sent*.
3. Si Rails no está, el evento queda *pending*. El servicio
   ``reputation-worker`` ejecuta ``retry_reputation_events`` cada 60 s y lo
   reenvía. Reenviar es seguro: Rails ignora un ``eventId`` repetido.
"""
from __future__ import annotations

import logging
from typing import Any

from django.db import transaction
from django.utils import timezone

from .models import ReputationOutbox
from .rails_client import (
    breaker,
    OPEN,
    seller_meta_from_rails,
    send_reputation_event,
    sync_seller_meta_on_products,
)

logger = logging.getLogger(__name__)


def enqueue_reputation_event(username: str, event_id: str, payload: dict[str, Any]) -> None:
    """Debe llamarse dentro del transaction.atomic() del cambio de negocio."""
    ReputationOutbox.objects.get_or_create(
        event_id=event_id,
        defaults={"username": username, "payload": payload},
    )
    transaction.on_commit(lambda: _deliver_safely(event_id))


def _deliver_safely(event_id: str) -> None:
    # El cambio de negocio ya está confirmado: un fallo aquí no debe devolver
    # 500 al cliente. El evento sigue pendiente y lo reenviará el worker.
    try:
        deliver(event_id)
    except Exception:  # noqa: BLE001
        logger.exception("Fallo enviando %s; queda pendiente en el outbox", event_id)


def deliver(event_id: str) -> bool:
    """Intenta enviar un evento pendiente. Devuelve True si quedó enviado."""
    event = ReputationOutbox.objects.filter(
        event_id=event_id, status=ReputationOutbox.PENDING
    ).first()
    if event is None:  # ya enviado (p. ej. por el worker) o inexistente
        return True

    result = send_reputation_event(event.username, event.payload, event.event_id)
    now = timezone.now()

    if result.ok:
        ReputationOutbox.objects.filter(pk=event.pk, status=ReputationOutbox.PENDING).update(
            status=ReputationOutbox.SENT, sent_at=now, attempts=event.attempts + 1, last_error=""
        )
        meta = seller_meta_from_rails(result.data or {}, event.username)
        if meta:
            sync_seller_meta_on_products(event.username, meta)
        return True

    if result.short_circuited:
        # No se llegó a llamar a Rails: no cuenta como intento.
        return False

    new_status = ReputationOutbox.PENDING if result.retryable else ReputationOutbox.FAILED
    ReputationOutbox.objects.filter(pk=event.pk, status=ReputationOutbox.PENDING).update(
        status=new_status, attempts=event.attempts + 1, last_error=result.error[:500]
    )
    if new_status == ReputationOutbox.FAILED:
        logger.error("Evento %s rechazado por Rails (%s): no se reintentará", event_id, result.error)
    return False


def retry_pending(limit: int = 100) -> tuple[int, int]:
    """Reenvía pendientes en orden de llegada. Devuelve (enviados, pendientes que quedan)."""
    sent = 0
    ids = list(
        ReputationOutbox.objects.filter(status=ReputationOutbox.PENDING)
        .order_by("created_at")
        .values_list("event_id", flat=True)[:limit]
    )
    for event_id in ids:
        if deliver(event_id):
            sent += 1
        elif breaker.state == OPEN:
            break  # Rails sigue caído: no insistir hasta el próximo ciclo
    return sent, pending_count()


def pending_count() -> int:
    return ReputationOutbox.objects.filter(status=ReputationOutbox.PENDING).count()
