"""Escrow transaction state machine.

Steps are stored as a JSON array on the Transaction itself rather than as a
separate table — the pipeline is short, well known, and never queried
relationally. This keeps the API output a perfect 1:1 with the existing
``Transaction`` TS interface.
"""
from __future__ import annotations

from django.db import models
from django.db.models import Q


STATUS_CHOICES = (
    ("Escrow Held", "Escrow Held"),
    ("Shipped", "Shipped"),
    ("Delivered", "Delivered"),
    ("Verification Passed", "Verification Passed"),
    ("Released", "Released"),
    ("Disputed", "Disputed"),
    ("Refunded", "Refunded"),
)


class Transaction(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    product_id = models.CharField(max_length=64)
    product_title = models.CharField(max_length=255)
    product_thumbnail_url = models.URLField(max_length=500, blank=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    buyer_username = models.CharField(max_length=64)
    seller_username = models.CharField(max_length=64)
    current_status = models.CharField(
        max_length=32, choices=STATUS_CHOICES, default="Escrow Held"
    )
    steps = models.JSONField(default=list)
    tracking_code = models.CharField(max_length=64, blank=True, default="")
    dispute_reason = models.TextField(blank=True, default="")
    review_submitted = models.BooleanField(default=False)
    verification_deadline = models.DateTimeField(null=True, blank=True)
    created_at = models.DateField()
    # Cabecera Idempotency-Key del POST que creó la transacción (paso 4).
    idempotency_key = models.CharField(max_length=64, null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            # Un mismo comprador no puede crear dos transacciones con la misma clave.
            models.UniqueConstraint(
                fields=["buyer_username", "idempotency_key"],
                condition=Q(idempotency_key__isnull=False),
                name="uniq_tx_idempotency_per_buyer",
            )
        ]

    def __str__(self) -> str:
        return f"{self.id} · {self.product_title} ({self.current_status})"
