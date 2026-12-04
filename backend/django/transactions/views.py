from __future__ import annotations

import time
from datetime import date, timedelta

from django.db import IntegrityError
from django.db import transaction as db_transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from core.cache import bump_products_version
from core.outbox import enqueue_reputation_event
from core.rails_client import refund_payload, sale_completed_payload
from products.models import Product

from .models import Transaction
from .serializers import (
    CreateTransactionSerializer,
    DisputeSerializer,
    ShippedSerializer,
    TransactionSerializer,
)
from .state import (
    VERIFICATION_WINDOW_SECONDS,
    append_dispute,
    append_refund,
    initial_steps,
    mark_delivered,
    mark_released,
    mark_shipped,
    mark_verification_passed,
)


def _relative_media_url(url: str) -> str:
    # Strip scheme + host from any absolute /media/ URL, whatever the domain.
    idx = url.find("/media/")
    if idx > 0 and url.startswith(("http://", "https://")):
        return url[idx:]
    return url


def _require_user(request):
    user = getattr(request, "user", None)
    if not user or not getattr(user, "is_authenticated", False):
        raise PermissionDenied("Debes iniciar sesión.")
    return user


IDEMPOTENCY_HEADER = "Idempotency-Key"
MAX_IDEMPOTENCY_KEY_LEN = 64


def _idempotent_replay(user, key: str, product_id: str):
    """Si ya existe una transacción del comprador con esta clave, devuelve la
    misma respuesta (201) en lugar de crear otra compra."""
    existing = Transaction.objects.filter(
        buyer_username=user.username, idempotency_key=key
    ).first()
    if existing is None:
        return None
    if existing.product_id != product_id:
        return Response(
            {"detail": "La Idempotency-Key ya se usó para otra compra."},
            status=status.HTTP_422_UNPROCESSABLE_ENTITY,
        )
    response = Response(TransactionSerializer(existing).data, status=status.HTTP_201_CREATED)
    response["Idempotent-Replayed"] = "true"
    return response


@api_view(["GET", "POST"])
def transaction_list(request):
    if request.method == "GET":
        user = _require_user(request)
        qs = Transaction.objects.filter(
            Q(buyer_username=user.username) | Q(seller_username=user.username)
        )
        return Response(TransactionSerializer(qs, many=True).data)

    user = _require_user(request)
    if user.role != "buyer":
        raise PermissionDenied("Solo los compradores pueden iniciar compras.")

    payload = CreateTransactionSerializer(data=request.data)
    payload.is_valid(raise_exception=True)
    product_id = payload.validated_data["productId"]

    # Idempotencia: un POST repetido con la misma clave no crea otra compra.
    idem_key = (request.headers.get(IDEMPOTENCY_HEADER) or "").strip() or None
    if idem_key is not None:
        if len(idem_key) > MAX_IDEMPOTENCY_KEY_LEN:
            raise ValidationError(f"{IDEMPOTENCY_HEADER} admite como máximo 64 caracteres.")
        replay = _idempotent_replay(user, idem_key, product_id)
        if replay is not None:
            return replay

    product = get_object_or_404(Product, pk=product_id)

    if not product.active or product.stock <= 0:
        raise ValidationError("Este producto no está disponible actualmente.")
    if product.seller_username == user.username:
        raise ValidationError("No puedes comprar tu propia publicación.")

    try:
        with db_transaction.atomic():
            product.stock = max(0, product.stock - 1)
            if product.stock == 0:
                product.active = False
            product.save(update_fields=["stock", "active"])

            tx = Transaction.objects.create(
                id=f"tx-{int(time.time() * 1000)}",
                product_id=product.id,
                product_title=product.title,
                product_thumbnail_url=_relative_media_url(product.thumbnail_url),
                amount=product.price,
                buyer_username=user.username,
                seller_username=product.seller_username,
                current_status="Escrow Held",
                steps=initial_steps(initiated=True),
                created_at=date.today(),
                idempotency_key=idem_key,
            )
            db_transaction.on_commit(bump_products_version)  # cambió el stock
    except IntegrityError:
        # Dos POST simultáneos con la misma clave: el índice único hizo fallar a
        # este (y se revirtió su descuento de stock). Devolvemos el que ganó.
        if idem_key is not None:
            replay = _idempotent_replay(user, idem_key, product_id)
            if replay is not None:
                return replay
        raise

    return Response(TransactionSerializer(tx).data, status=status.HTTP_201_CREATED)


@api_view(["GET"])
def transaction_detail(request, pk: str):
    user = _require_user(request)
    tx = get_object_or_404(Transaction, pk=pk)
    if user.username not in (tx.buyer_username, tx.seller_username):
        raise PermissionDenied("Esta transacción no te pertenece.")
    return Response(TransactionSerializer(tx).data)


@api_view(["POST"])
def transaction_ship(request, pk: str):
    user = _require_user(request)
    tx = get_object_or_404(Transaction, pk=pk)
    if user.username != tx.seller_username:
        raise PermissionDenied("Solo el vendedor puede marcar el envío.")
    if tx.current_status != "Escrow Held":
        raise ValidationError("La transacción no está en estado enviable.")

    payload = ShippedSerializer(data=request.data)
    payload.is_valid(raise_exception=True)
    code = payload.validated_data["trackingCode"]

    tx.tracking_code = code
    tx.current_status = "Shipped"
    tx.steps = mark_shipped(tx.steps, code)
    tx.save()
    return Response(TransactionSerializer(tx).data)


@api_view(["POST"])
def transaction_confirm(request, pk: str):
    user = _require_user(request)
    tx = get_object_or_404(Transaction, pk=pk)
    if user.username != tx.buyer_username:
        raise PermissionDenied("Solo el comprador puede confirmar la recepción.")
    if tx.current_status != "Shipped":
        raise ValidationError(
            "Solo puedes confirmar la recepción cuando el pedido está enviado."
        )

    tx.current_status = "Delivered"
    tx.verification_deadline = timezone.now() + timedelta(
        seconds=VERIFICATION_WINDOW_SECONDS
    )
    tx.steps = mark_delivered(tx.steps)
    tx.save()
    return Response(TransactionSerializer(tx).data)


@api_view(["POST"])
def transaction_verify(request, pk: str):
    user = _require_user(request)
    tx = get_object_or_404(Transaction, pk=pk)
    if user.username != tx.buyer_username:
        raise PermissionDenied("Solo el comprador puede confirmar la verificación técnica.")
    if tx.current_status != "Delivered":
        raise ValidationError("La verificación solo está disponible tras confirmar la recepción.")

    now = timezone.now()
    if tx.verification_deadline:
        remaining = (tx.verification_deadline - now).total_seconds()
        if remaining > 0:
            raise ValidationError(
                f"La ventana de verificación aún está activa. Espera {int(remaining) + 1}s.",
                code="verification_pending",
            )

    # Liberación + evento "venta completada" en la misma transacción (outbox).
    with db_transaction.atomic():
        tx.current_status = "Released"
        tx.steps = mark_verification_passed(mark_released(tx.steps))
        tx.save()
        enqueue_reputation_event(
            tx.seller_username, f"sale_completed:{tx.id}", sale_completed_payload()
        )
        db_transaction.on_commit(bump_products_version)  # cambia la reputación visible
    return Response(TransactionSerializer(tx).data)


@api_view(["POST"])
def transaction_dispute(request, pk: str):
    user = _require_user(request)
    tx = get_object_or_404(Transaction, pk=pk)
    if user.username != tx.buyer_username:
        raise PermissionDenied("Solo el comprador puede abrir una disputa.")
    if tx.current_status != "Delivered":
        raise ValidationError(
            "Las disputas solo pueden abrirse durante la ventana de verificación técnica."
        )

    payload = DisputeSerializer(data=request.data)
    payload.is_valid(raise_exception=True)
    reason = payload.validated_data["reason"]

    # Disputa/reembolso + evento "refund" en la misma transacción (outbox).
    with db_transaction.atomic():
        tx.dispute_reason = reason
        tx.steps = append_dispute(tx.steps, reason)
        tx.current_status = "Refunded"
        tx.steps = append_refund(tx.steps)
        tx.save()
        enqueue_reputation_event(tx.seller_username, f"refund:{tx.id}", refund_payload())
        db_transaction.on_commit(bump_products_version)  # cambia la reputación visible
    return Response(TransactionSerializer(tx).data)


@api_view(["POST"])
def transaction_review_marker(request, pk: str):
    user = _require_user(request)
    tx = get_object_or_404(Transaction, pk=pk)
    if user.username != tx.buyer_username:
        raise PermissionDenied("Solo el comprador puede marcar la reseña como enviada.")
    tx.review_submitted = True
    tx.save(update_fields=["review_submitted"])
    return Response(TransactionSerializer(tx).data)
