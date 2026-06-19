"""Sample escrow transactions used to seed Transaction Tracker views."""
from __future__ import annotations

from datetime import date
from decimal import Decimal

from .sellers import placeholder

TRANSACTIONS: list[dict] = [
    {
        "id": "tx-001",
        "product_id": "p-101",
        "product_title": "ThinkPad X1 Carbon Gen 11 — Dev Edition",
        "product_thumbnail_url": placeholder("ThinkPad X1 Gen 11", "0c0a14"),
        "amount": Decimal("1149.00"),
        "buyer_username": "buyer_demo",
        "seller_username": "hexcore_dev",
        "current_status": "Shipped",
        "steps": [
            {
                "id": "Escrow Held",
                "label": "Custodia retenida",
                "description": "Fondos asegurados por la custodia de TechSwap.",
                "completedAt": "2026-05-18 14:02",
            },
            {
                "id": "Shipped",
                "label": "Enviado",
                "description": "DHL seguimiento #JD024220003012345",
                "completedAt": "2026-05-19 09:41",
            },
            {
                "id": "Delivered",
                "label": "Entregado",
                "description": "Pendiente de confirmación del mensajero.",
            },
            {
                "id": "Verification Passed",
                "label": "Verificación técnica",
                "description": "El comprador debe confirmar las specs en 48h desde la entrega.",
            },
            {
                "id": "Released",
                "label": "Fondos liberados",
                "description": "Liberados al vendedor tras la verificación.",
            },
        ],
        "tracking_code": "JD024220003012345",
        "created_at": date(2026, 5, 18),
    },
    {
        "id": "tx-002",
        "product_id": "p-401",
        "product_title": "Samsung 990 Pro 2TB NVMe",
        "product_thumbnail_url": placeholder("990 Pro 2TB", "0c0a14"),
        "amount": Decimal("159.00"),
        "buyer_username": "buyer_demo",
        "seller_username": "hexcore_dev",
        "current_status": "Verification Passed",
        "steps": [
            {
                "id": "Escrow Held",
                "label": "Custodia retenida",
                "description": "Fondos asegurados por la custodia de TechSwap.",
                "completedAt": "2026-05-10 17:11",
            },
            {
                "id": "Shipped",
                "label": "Enviado",
                "description": "USPS",
                "completedAt": "2026-05-11 12:05",
            },
            {
                "id": "Delivered",
                "label": "Entregado",
                "description": "Firmado por el destinatario.",
                "completedAt": "2026-05-13 10:14",
            },
            {
                "id": "Verification Passed",
                "label": "Verificación técnica",
                "description": "SMART verificado, velocidades confirmadas.",
                "completedAt": "2026-05-13 21:00",
            },
            {
                "id": "Released",
                "label": "Fondos liberados",
                "description": "Liberados al vendedor.",
            },
        ],
        "created_at": date(2026, 5, 10),
    },
    {
        "id": "tx-003",
        "product_id": "p-201",
        "product_title": "NVIDIA RTX 4090 Founders Edition",
        "product_thumbnail_url": placeholder("RTX 4090 FE", "0c0a14"),
        "amount": Decimal("1399.00"),
        "buyer_username": "buyer_demo",
        "seller_username": "voltage_co",
        "current_status": "Escrow Held",
        "steps": [
            {
                "id": "Escrow Held",
                "label": "Custodia retenida",
                "description": "Fondos asegurados por la custodia de TechSwap.",
                "completedAt": "2026-05-20 11:33",
            },
            {
                "id": "Shipped",
                "label": "Enviado",
                "description": "Pendiente de despacho del vendedor.",
            },
            {
                "id": "Delivered",
                "label": "Entregado",
                "description": "Pendiente.",
            },
            {
                "id": "Verification Passed",
                "label": "Verificación técnica",
                "description": "Pendiente.",
            },
            {
                "id": "Released",
                "label": "Fondos liberados",
                "description": "Pendiente.",
            },
        ],
        "created_at": date(2026, 5, 20),
    },
]
