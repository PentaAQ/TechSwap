"""Serializers translate between the DB shape and the TS-friendly camelCase
JSON the existing frontend expects."""
from __future__ import annotations

from rest_framework import serializers

from .models import Product, Review

DIAGNOSTIC_TOOLS = {
    "CPU-Z",
    "GPU-Z",
    "CrystalDiskInfo",
    "HWiNFO",
    "AIDA64",
    "Cinebench",
    "3DMark",
    "BatteryReport",
}


class DiagnosticScreenshotSerializer(serializers.Serializer):
    id = serializers.CharField(required=False)
    tool = serializers.CharField()
    caption = serializers.CharField()
    imageUrl = serializers.CharField()

    def validate_tool(self, value: str) -> str:
        if value not in DIAGNOSTIC_TOOLS:
            raise serializers.ValidationError(f"Herramienta diagnóstica no válida: {value}")
        return value

    def validate_imageUrl(self, value: str) -> str:
        if not value or not value.strip():
            raise serializers.ValidationError("La URL de la captura diagnóstica es obligatoria.")
        return value.strip()


class ReviewSerializer(serializers.ModelSerializer):
    reviewerUsername = serializers.CharField(source="reviewer_username")
    performanceScore = serializers.IntegerField(source="performance_score")
    accuracyScore = serializers.IntegerField(source="accuracy_score")
    date = serializers.DateField()

    class Meta:
        model = Review
        fields = [
            "id",
            "reviewerUsername",
            "rating",
            "performanceScore",
            "accuracyScore",
            "comment",
            "date",
        ]


class ProductSerializer(serializers.ModelSerializer):
    """Product serializer that returns the TS `Product` shape."""

    originalPrice = serializers.DecimalField(
        source="original_price",
        max_digits=10,
        decimal_places=2,
        required=False,
        allow_null=True,
    )
    thumbnailUrl = serializers.CharField(source="thumbnail_url")
    galleryUrls = serializers.JSONField(source="gallery_urls")
    diagnosticScreenshots = serializers.JSONField(source="diagnostic_screenshots")
    techTags = serializers.JSONField(source="tech_tags")
    specs = serializers.SerializerMethodField()
    seller = serializers.SerializerMethodField()
    reviews = ReviewSerializer(many=True, read_only=True)
    createdAt = serializers.DateField(source="created_at")
    price = serializers.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        model = Product
        fields = [
            "id",
            "title",
            "category",
            "price",
            "originalPrice",
            "description",
            "thumbnailUrl",
            "galleryUrls",
            "condition",
            "specs",
            "diagnosticScreenshots",
            "lifecycle",
            "techTags",
            "seller",
            "reviews",
            "stock",
            "active",
            "createdAt",
        ]

    def get_specs(self, obj: Product) -> dict:
        return {
            "performance": obj.performance_specs or {},
            "physical": obj.physical_condition or {},
        }

    def get_seller(self, obj: Product) -> dict:
        meta = obj.seller_meta or {}
        meta.setdefault("id", obj.seller_id)
        meta.setdefault("username", obj.seller_username)
        return meta


class ProductWriteSerializer(serializers.Serializer):
    """Accepts the camelCase payload the frontend sends when creating/updating
    a listing and writes it through to the underlying model."""

    id = serializers.CharField(required=False)
    title = serializers.CharField()
    category = serializers.CharField()
    price = serializers.DecimalField(max_digits=10, decimal_places=2)
    originalPrice = serializers.DecimalField(
        max_digits=10, decimal_places=2, required=False, allow_null=True
    )
    description = serializers.CharField()
    thumbnailUrl = serializers.CharField(required=False, allow_blank=True)
    galleryUrls = serializers.ListField(child=serializers.CharField(), required=False)
    condition = serializers.CharField()
    specs = serializers.DictField(required=False)
    diagnosticScreenshots = serializers.ListField(required=False)
    lifecycle = serializers.DictField(required=False)
    techTags = serializers.ListField(child=serializers.CharField(), required=False)
    seller = serializers.DictField(required=False)
    stock = serializers.IntegerField(required=False, default=1)
    active = serializers.BooleanField(required=False, default=True)
    createdAt = serializers.DateField(required=False)

    def validate(self, attrs: dict) -> dict:
        if self.partial:
            return attrs

        gallery = attrs.get("galleryUrls") or []
        if len(gallery) < 1:
            raise serializers.ValidationError(
                {"galleryUrls": "Debes incluir al menos una foto del producto."}
            )

        diagnostics = attrs.get("diagnosticScreenshots") or []
        if len(diagnostics) < 1:
            raise serializers.ValidationError(
                {
                    "diagnosticScreenshots": (
                        "Debes incluir al menos una captura diagnóstica "
                        "(CPU-Z, CrystalDiskInfo, etc.)."
                    )
                }
            )

        diag_serializer = DiagnosticScreenshotSerializer(data=diagnostics, many=True)
        diag_serializer.is_valid(raise_exception=True)
        attrs["diagnosticScreenshots"] = diag_serializer.validated_data

        return attrs

    def to_internal(self) -> dict:
        data = self.validated_data
        specs = data.get("specs") or {}
        seller = data.get("seller") or {}
        return {
            "title": data["title"],
            "category": data["category"],
            "price": data["price"],
            "original_price": data.get("originalPrice"),
            "description": data["description"],
            "thumbnail_url": data.get("thumbnailUrl") or "",
            "gallery_urls": data.get("galleryUrls") or [],
            "condition": data["condition"],
            "performance_specs": specs.get("performance") or {},
            "physical_condition": specs.get("physical") or {},
            "diagnostic_screenshots": data.get("diagnosticScreenshots") or [],
            "lifecycle": data.get("lifecycle") or {},
            "tech_tags": data.get("techTags") or [],
            "seller_id": str(seller.get("id") or ""),
            "seller_username": str(seller.get("username") or ""),
            "seller_meta": seller,
            "stock": data.get("stock", 1),
            "active": data.get("active", True),
        }


class ReviewWriteSerializer(serializers.Serializer):
    rating = serializers.IntegerField(min_value=1, max_value=5)
    performanceScore = serializers.IntegerField(min_value=1, max_value=5)
    accuracyScore = serializers.IntegerField(min_value=1, max_value=5)
    comment = serializers.CharField()
