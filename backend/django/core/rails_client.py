"""HTTP client for syncing seller reputation with the Rails identity service."""
from __future__ import annotations

import json
import urllib.error
import urllib.request
from typing import Any

from django.conf import settings


def _patch_reputation(username: str, payload: dict[str, Any]) -> dict[str, Any] | None:
    url = f"{settings.RAILS_URL.rstrip('/')}/api/v1/users/{username}/reputation"
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={
            "Content-Type": "application/json",
            "X-TechSwap-Internal": settings.INTERNAL_API_SECRET,
        },
        method="PATCH",
    )
    try:
        with urllib.request.urlopen(req, timeout=5) as res:
            return json.loads(res.read().decode("utf-8"))
    except (urllib.error.URLError, json.JSONDecodeError, TimeoutError):
        return None


def apply_review_reputation(
    username: str,
    *,
    rating: int,
    performance: int,
    accuracy: int,
) -> dict[str, Any] | None:
    return _patch_reputation(
        username,
        {
            "event": "review",
            "rating": rating,
            "performanceScore": performance,
            "accuracyScore": accuracy,
        },
    )


def record_sale_completed(username: str) -> dict[str, Any] | None:
    return _patch_reputation(username, {"event": "sale_completed"})


def record_refund(username: str) -> dict[str, Any] | None:
    return _patch_reputation(username, {"event": "refund"})


def sync_seller_meta_on_products(username: str, seller_meta: dict[str, Any]) -> None:
    from products.models import Product

    Product.objects.filter(seller_username=username).update(seller_meta=seller_meta)
