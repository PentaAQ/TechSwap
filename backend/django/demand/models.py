from __future__ import annotations

from django.db import models


class DemandItem(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    label = models.CharField(max_length=128)
    category = models.CharField(max_length=32)
    demand_score = models.IntegerField()
    weekly_growth_pct = models.DecimalField(max_digits=5, decimal_places=1)
    monthly_growth_pct = models.DecimalField(max_digits=5, decimal_places=1)
    searches = models.IntegerField()
    scarcity_score = models.IntegerField()
    avg_price_usd = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        ordering = ["-demand_score"]

    def __str__(self) -> str:
        return f"{self.id} · {self.label}"
