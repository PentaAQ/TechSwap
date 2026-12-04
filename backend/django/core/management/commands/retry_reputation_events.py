"""Reenvía los eventos de reputación pendientes del outbox.

Uso:
    python manage.py retry_reputation_events            # una pasada
    python manage.py retry_reputation_events --loop     # servicio reputation-worker

En modo --loop reintenta cada --interval segundos (60 por defecto) y expone en
--metrics-port (9200) las métricas para Prometheus, entre ellas
techswap_reputation_outbox_pending (actualizada cada 5 s).
"""
from __future__ import annotations

import logging
import signal
import time

from django.core.management.base import BaseCommand
from django.db import close_old_connections
from prometheus_client import Counter, Gauge, start_http_server

from core.outbox import pending_count, retry_pending

logger = logging.getLogger(__name__)

OUTBOX_PENDING = Gauge(
    "techswap_reputation_outbox_pending",
    "Eventos de reputación pendientes de enviar a Rails.",
)
OUTBOX_SENT = Counter(
    "techswap_reputation_outbox_resent",
    "Eventos pendientes que el worker logró enviar a Rails.",
)
WORKER_RUNS = Counter(
    "techswap_reputation_worker_runs",
    "Pasadas de reintento ejecutadas por el worker.",
)


class Command(BaseCommand):
    help = "Reenvía a Rails los eventos de reputación pendientes (outbox)."

    def add_arguments(self, parser):
        parser.add_argument("--loop", action="store_true", help="Ejecutar indefinidamente.")
        parser.add_argument("--interval", type=int, default=60, help="Segundos entre reintentos.")
        parser.add_argument("--metrics-port", type=int, default=9200)

    def handle(self, *args, **options):
        if not options["loop"]:
            sent, pending = retry_pending()
            self.stdout.write(f"Enviados: {sent} · pendientes: {pending}")
            return

        start_http_server(options["metrics_port"])
        stop = {"flag": False}
        signal.signal(signal.SIGTERM, lambda *_: stop.update(flag=True))
        interval = options["interval"]
        self.stdout.write(
            f"reputation-worker: reintento cada {interval}s, métricas en :{options['metrics_port']}"
        )

        next_retry = time.monotonic()
        while not stop["flag"]:
            close_old_connections()
            try:
                if time.monotonic() >= next_retry:
                    sent, pending = retry_pending()
                    WORKER_RUNS.inc()
                    OUTBOX_SENT.inc(sent)
                    if sent or pending:
                        self.stdout.write(f"Reenviados: {sent} · pendientes: {pending}")
                    next_retry = time.monotonic() + interval
                OUTBOX_PENDING.set(pending_count())
            except Exception:  # noqa: BLE001 - p. ej. PostgreSQL reiniciando
                logger.exception("Fallo en el ciclo del worker; se reintenta en el próximo ciclo")
            time.sleep(5)
