"""Product catalog models.

These models intentionally use string PKs (e.g. ``p-101``, ``rv-101-1``) so
existing frontend code that references mock IDs keeps working.
JSONFields hold the rich nested data (specs, lifecycle, diagnostics) — SQLite
supports JSONField out of the box since Django 3.1.
"""
from __future__ import annotations

from django.db import models


CATEGORY_CHOICES = (
    ("Laptop", "Laptop"),
    ("GPU", "GPU"),
    ("CPU", "CPU"),
    ("SSD", "SSD"),
    ("RAM", "RAM"),
    ("Motherboard", "Motherboard"),
)

CONDITION_CHOICES = (
    ("Like New", "Like New"),
    ("Excellent", "Excellent"),
    ("Good", "Good"),
    ("Fair", "Fair"),
    ("For Parts", "For Parts"),
)


class Product(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    title = models.CharField(max_length=255)
    category = models.CharField(max_length=32, choices=CATEGORY_CHOICES)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    original_price = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True
    )
    description = models.TextField()
    thumbnail_url = models.URLField(max_length=500)
    gallery_urls = models.JSONField(default=list)
    condition = models.CharField(max_length=32, choices=CONDITION_CHOICES)

    # Nested spec blobs mirror the TS `PerformanceSpecs` and `PhysicalCondition` types.
    performance_specs = models.JSONField(default=dict)
    physical_condition = models.JSONField(default=dict)

    diagnostic_screenshots = models.JSONField(default=list)
    lifecycle = models.JSONField(default=dict)
    tech_tags = models.JSONField(default=list)

    # Seller info is denormalized from Rails so the marketplace can render
    # without an extra cross-service hop. Rails remains the source of truth and
    # may push updates here via a maintenance task.
    seller_id = models.CharField(max_length=64)
    seller_username = models.CharField(max_length=64)
    seller_meta = models.JSONField(default=dict)

    stock = models.IntegerField(default=1)
    active = models.BooleanField(default=True)
    created_at = models.DateField()

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.id} · {self.title}"


class Review(models.Model):
    id = models.CharField(primary_key=True, max_length=64)
    product = models.ForeignKey(
        Product, related_name="reviews", on_delete=models.CASCADE
    )
    reviewer_username = models.CharField(max_length=64)
    rating = models.IntegerField()
    performance_score = models.IntegerField()
    accuracy_score = models.IntegerField()
    comment = models.TextField()
    date = models.DateField()

    class Meta:
        ordering = ["-date"]

    def __str__(self) -> str:
        return f"{self.reviewer_username} → {self.product_id}"
