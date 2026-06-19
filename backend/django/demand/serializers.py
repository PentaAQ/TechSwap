from rest_framework import serializers

from .models import DemandItem


class DemandItemSerializer(serializers.ModelSerializer):
    demandScore = serializers.IntegerField(source="demand_score")
    weeklyGrowthPct = serializers.DecimalField(
        source="weekly_growth_pct", max_digits=5, decimal_places=1
    )
    monthlyGrowthPct = serializers.DecimalField(
        source="monthly_growth_pct", max_digits=5, decimal_places=1
    )
    scarcityScore = serializers.IntegerField(source="scarcity_score")
    avgPriceUsd = serializers.DecimalField(
        source="avg_price_usd", max_digits=10, decimal_places=2
    )

    class Meta:
        model = DemandItem
        fields = [
            "id",
            "label",
            "category",
            "demandScore",
            "weeklyGrowthPct",
            "monthlyGrowthPct",
            "searches",
            "scarcityScore",
            "avgPriceUsd",
        ]
