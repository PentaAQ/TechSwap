from __future__ import annotations

import math

from django.utils import timezone
from rest_framework import serializers

from .models import Transaction


class TransactionSerializer(serializers.ModelSerializer):
    productId = serializers.CharField(source="product_id")
    productTitle = serializers.CharField(source="product_title")
    productThumbnailUrl = serializers.CharField(source="product_thumbnail_url")
    amount = serializers.DecimalField(max_digits=10, decimal_places=2)
    buyerUsername = serializers.CharField(source="buyer_username")
    sellerUsername = serializers.CharField(source="seller_username")
    currentStatus = serializers.CharField(source="current_status")
    trackingCode = serializers.CharField(source="tracking_code", allow_blank=True)
    disputeReason = serializers.CharField(source="dispute_reason", allow_blank=True)
    reviewSubmitted = serializers.BooleanField(source="review_submitted")
    verificationDeadline = serializers.DateTimeField(
        source="verification_deadline", allow_null=True, required=False
    )
    verificationSecondsRemaining = serializers.SerializerMethodField()
    createdAt = serializers.DateField(source="created_at")

    def get_verificationSecondsRemaining(self, obj: Transaction) -> int:
        if obj.current_status != "Delivered" or not obj.verification_deadline:
            return 0
        remaining = (obj.verification_deadline - timezone.now()).total_seconds()
        if remaining <= 0:
            return 0
        return math.ceil(remaining)

    class Meta:
        model = Transaction
        fields = [
            "id",
            "productId",
            "productTitle",
            "productThumbnailUrl",
            "amount",
            "buyerUsername",
            "sellerUsername",
            "currentStatus",
            "steps",
            "trackingCode",
            "disputeReason",
            "reviewSubmitted",
            "verificationDeadline",
            "verificationSecondsRemaining",
            "createdAt",
        ]


class CreateTransactionSerializer(serializers.Serializer):
    productId = serializers.CharField()


class ShippedSerializer(serializers.Serializer):
    trackingCode = serializers.CharField()


class DisputeSerializer(serializers.Serializer):
    reason = serializers.CharField()
