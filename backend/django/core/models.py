"""Outbox transaccional de eventos de reputación hacia Rails."""
from __future__ import annotations

from django.db import models


class ReputationOutbox(models.Model):
    PENDING = "pending"
    SENT = "sent"
    FAILED = "failed"  # Rails lo rechazó con 4xx: no se reintenta
    STATUS_CHOICES = ((PENDING, PENDING), (SENT, SENT), (FAILED, FAILED))

    # Id estable del evento (p. ej. "sale_completed:tx-123"). Rails lo usa para
    # ignorar duplicados, por eso reenviar es seguro.
    event_id = models.CharField(max_length=128, unique=True)
    username = models.CharField(max_length=64)
    payload = models.JSONField()
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default=PENDING, db_index=True)
    attempts = models.IntegerField(default=0)
    last_error = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    sent_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "core_reputation_outbox"
        ordering = ["created_at"]

    def __str__(self) -> str:
        return f"{self.event_id} ({self.status})"
