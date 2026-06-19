"""Escrow state machine helpers — kept out of views.py so the same logic can
be reused by the seed command and tests."""
from __future__ import annotations

from datetime import datetime, timezone

PIPELINE = [
    "Escrow Held",
    "Shipped",
    "Delivered",
    "Verification Passed",
    "Released",
]

VERIFICATION_WINDOW_SECONDS = 30


def now_str() -> str:
    return datetime.now(tz=timezone.utc).strftime("%Y-%m-%d %H:%M")


def initial_steps(initiated: bool = True) -> list[dict]:
    steps: list[dict] = [
        {
            "id": "Escrow Held",
            "label": "Custodia retenida",
            "description": "Fondos asegurados por la custodia de TechSwap.",
        },
        {
            "id": "Shipped",
            "label": "Enviado",
            "description": "Pendiente de despacho del vendedor.",
        },
        {
            "id": "Delivered",
            "label": "Entregado",
            "description": "Pendiente de confirmación del comprador.",
        },
        {
            "id": "Verification Passed",
            "label": "Verificación técnica",
            "description": "Ventana de verificación de 30s para el comprador.",
        },
        {
            "id": "Released",
            "label": "Fondos liberados",
            "description": "Pendiente.",
        },
    ]
    if initiated:
        steps[0]["completedAt"] = now_str()
    return steps


def _patch_step(steps: list[dict], step_id: str, **fields) -> list[dict]:
    out = []
    for step in steps:
        if step["id"] == step_id:
            out.append({**step, **fields})
        else:
            out.append(step)
    return out


def mark_shipped(steps: list[dict], tracking_code: str) -> list[dict]:
    steps = _patch_step(
        steps,
        "Escrow Held",
        description="Pago retenido en custodia.",
    )
    return _patch_step(
        steps,
        "Shipped",
        completedAt=now_str(),
        description=f"Enviado · seguimiento {tracking_code}",
    )


def mark_delivered(steps: list[dict]) -> list[dict]:
    steps = _patch_step(steps, "Shipped", description="Producto en tránsito.")
    return _patch_step(
        steps,
        "Delivered",
        completedAt=now_str(),
        description=(
            "Comprador confirmó la recepción. "
            "Ventana de verificación técnica de 30s activa."
        ),
    )


def mark_verification_passed(steps: list[dict]) -> list[dict]:
    return _patch_step(
        steps,
        "Verification Passed",
        completedAt=now_str(),
        description="Verificación técnica completada.",
    )


def mark_released(steps: list[dict]) -> list[dict]:
    return _patch_step(
        steps,
        "Released",
        completedAt=now_str(),
        description="Fondos liberados al vendedor.",
    )


def append_dispute(steps: list[dict], reason: str) -> list[dict]:
    return [
        *steps,
        {
            "id": "Disputed",
            "label": "Disputa",
            "description": reason,
            "completedAt": now_str(),
        },
    ]


def append_refund(steps: list[dict]) -> list[dict]:
    return [
        *steps,
        {
            "id": "Refunded",
            "label": "Reembolso",
            "description": "Reembolso completo al comprador.",
            "completedAt": now_str(),
        },
    ]
