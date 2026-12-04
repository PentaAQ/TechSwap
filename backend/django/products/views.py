from __future__ import annotations

import time
from datetime import date
from decimal import Decimal

from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from core.cache import (
    bump_products_version,
    cache_get,
    cache_set,
    product_detail_key,
    product_list_key,
)
from core.outbox import enqueue_reputation_event
from core.rails_client import review_payload

from .models import Product, Review
from .serializers import (
    ProductSerializer,
    ProductWriteSerializer,
    ReviewSerializer,
    ReviewWriteSerializer,
)


def _filter_queryset(request) -> list[Product]:
    qs = Product.objects.all().prefetch_related("reviews")
    params = request.query_params

    category = params.get("category")
    if category:
        qs = qs.filter(category=category)

    condition = params.get("condition")
    if condition:
        qs = qs.filter(condition=condition)

    seller = params.get("seller") or params.get("sellerUsername")
    if seller:
        qs = qs.filter(seller_username=seller)

    active = params.get("active")
    if active is not None:
        qs = qs.filter(active=active.lower() in ("1", "true", "yes"))

    min_price = params.get("min_price") or params.get("minPrice")
    if min_price:
        try:
            qs = qs.filter(price__gte=Decimal(min_price))
        except Exception:
            pass

    max_price = params.get("max_price") or params.get("maxPrice")
    if max_price:
        try:
            qs = qs.filter(price__lte=Decimal(max_price))
        except Exception:
            pass

    search = params.get("q") or params.get("search")
    if search:
        qs = qs.filter(
            Q(title__icontains=search)
            | Q(description__icontains=search)
            | Q(seller_username__icontains=search)
        )

    return list(qs)


@api_view(["GET", "POST"])
def product_list(request):
    if request.method == "GET":
        # Cache-aside: la respuesta no depende del usuario, solo de los filtros.
        key = product_list_key(request.query_params)
        data = cache_get(key)
        if data is None:
            products = _filter_queryset(request)
            data = ProductSerializer(products, many=True).data
            cache_set(key, data)
        return Response(data)

    user = getattr(request, "user", None)
    if not user or not getattr(user, "is_authenticated", False):
        raise PermissionDenied("Authentication required to publish a listing.")
    if user.role != "seller":
        raise PermissionDenied("Only sellers can publish listings.")

    write = ProductWriteSerializer(data=request.data)
    write.is_valid(raise_exception=True)
    payload = write.to_internal()

    raw_id = (write.validated_data.get("id") or "").strip()
    pid = raw_id or f"p-user-{int(time.time() * 1000)}"

    payload["seller_id"] = payload["seller_id"] or user.id
    payload["seller_username"] = payload["seller_username"] or user.username
    if not payload["seller_meta"]:
        payload["seller_meta"] = {
            "id": user.id,
            "username": user.username,
            "trustBadges": [],
            "fulfillmentRatePct": 100.0,
            "cancellationRatePct": 0.0,
            "technicalTrustScore": 80,
            "totalSales": 0,
            "memberSince": str(date.today()),
            "avatarUrl": "",
        }

    created_at = write.validated_data.get("createdAt") or date.today()
    product = Product.objects.create(id=pid, created_at=created_at, **payload)
    bump_products_version()
    return Response(ProductSerializer(product).data, status=status.HTTP_201_CREATED)


@api_view(["GET", "PATCH", "DELETE"])
def product_detail(request, pk: str):
    if request.method == "GET":
        # Cache-aside del detalle (un 404 no se guarda).
        key = product_detail_key(pk)
        data = cache_get(key)
        if data is None:
            data = ProductSerializer(get_object_or_404(Product, pk=pk)).data
            cache_set(key, data)
        return Response(data)

    product = get_object_or_404(Product, pk=pk)

    user = getattr(request, "user", None)
    if not user or not getattr(user, "is_authenticated", False):
        raise PermissionDenied("Authentication required.")
    if product.seller_username != user.username and user.role != "seller":
        raise PermissionDenied("You can only modify your own listings.")

    if request.method == "DELETE":
        product.active = False
        product.save(update_fields=["active"])
        bump_products_version()
        return Response(status=status.HTTP_204_NO_CONTENT)

    write = ProductWriteSerializer(data=request.data, partial=True)
    write.is_valid(raise_exception=True)
    data = write.validated_data
    if "title" in data:
        product.title = data["title"]
    if "price" in data:
        product.price = data["price"]
    if "description" in data:
        product.description = data["description"]
    if "stock" in data:
        product.stock = data["stock"]
    if "active" in data:
        product.active = data["active"]
    if "category" in data:
        product.category = data["category"]
    if "condition" in data:
        product.condition = data["condition"]
    if "techTags" in data:
        product.tech_tags = data["techTags"]
    if "specs" in data:
        specs = data["specs"]
        if "performance" in specs:
            product.performance_specs = specs["performance"]
        if "physical" in specs:
            product.physical_condition = specs["physical"]
    if "thumbnailUrl" in data:
        product.thumbnail_url = data["thumbnailUrl"]
    if "galleryUrls" in data:
        product.gallery_urls = data["galleryUrls"]
    product.save()
    bump_products_version()
    return Response(ProductSerializer(product).data)


@api_view(["GET", "POST"])
def review_list(request, pk: str):
    product = get_object_or_404(Product, pk=pk)

    if request.method == "GET":
        return Response(ReviewSerializer(product.reviews.all(), many=True).data)

    user = getattr(request, "user", None)
    if not user or not getattr(user, "is_authenticated", False):
        raise PermissionDenied("Authentication required to leave a review.")

    write = ReviewWriteSerializer(data=request.data)
    write.is_valid(raise_exception=True)
    payload = write.validated_data
    # Reseña + evento de reputación en la misma transacción (outbox). Tras el
    # commit se envía a Rails; si Rails no está, queda pendiente y se reenvía.
    with transaction.atomic():
        review = Review.objects.create(
            id=f"rv-{int(time.time() * 1000)}",
            product=product,
            reviewer_username=user.username,
            rating=payload["rating"],
            performance_score=payload["performanceScore"],
            accuracy_score=payload["accuracyScore"],
            comment=payload["comment"],
            date=date.today(),
        )
        enqueue_reputation_event(
            product.seller_username,
            f"review:{review.id}",
            review_payload(
                rating=payload["rating"],
                performance=payload["performanceScore"],
                accuracy=payload["accuracyScore"],
            ),
        )
        transaction.on_commit(bump_products_version)  # las reseñas se ven en el producto

    return Response(ReviewSerializer(review).data, status=status.HTTP_201_CREATED)
