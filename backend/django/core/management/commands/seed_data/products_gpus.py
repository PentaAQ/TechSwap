"""GPU fixtures."""
from __future__ import annotations

from datetime import date
from decimal import Decimal

from .sellers import SELLERS, placeholder

GPUS: list[dict] = [
    {
        "id": "p-201",
        "title": "NVIDIA RTX 4090 Founders Edition",
        "category": "GPU",
        "price": Decimal("1399.00"),
        "original_price": Decimal("1599.00"),
        "description": (
            "Retirada de una estación de trabajo usada para fine-tuning de Stable "
            "Diffusion. Subvoltaje a -120mV — temperaturas máximas de 68°C bajo "
            "carga sostenida al 99%."
        ),
        "thumbnail_url": placeholder("RTX 4090 FE", "0c0a14"),
        "gallery_urls": [
            placeholder("4090 Lateral", "1e293b"),
            placeholder("4090 Trasera", "1f2937"),
        ],
        "condition": "Excellent",
        "performance_specs": {
            "gpu": "NVIDIA GeForce RTX 4090",
            "vramGb": 24,
            "cpuBoostGhz": 2.52,
            "benchmarkScore": 36120,
            "benchmarkName": "3DMark Time Spy",
        },
        "physical_condition": {
            "cosmeticGrade": "A",
            "hoursOfUse": 1900,
            "hasOriginalBox": True,
            "hasOriginalAccessories": True,
            "notes": "Almohadillas térmicas y pasta originales sustituidas hace 2 meses.",
        },
        "diagnostic_screenshots": [
            {
                "id": "d-201-1",
                "tool": "GPU-Z",
                "caption": "GPU-Z — RTX 4090, sin indicadores de firmware",
                "imageUrl": placeholder("GPU-Z", "1e293b"),
            },
            {
                "id": "d-201-2",
                "tool": "3DMark",
                "caption": "3DMark Time Spy — 36.120 puntos",
                "imageUrl": placeholder("3DMark TimeSpy", "1e293b"),
            },
        ],
        "lifecycle": {
            "manufacturedYear": 2023,
            "yearsOfUse": 1.5,
            "previousOwners": 1,
            "repairs": [
                {
                    "id": "r-201-1",
                    "date": "2026-03-01",
                    "description": "Reaplicación de pasta + sustitución de almohadillas térmicas",
                    "performedBy": "Self",
                }
            ],
        },
        "tech_tags": [
            "Listo para inferencia LLM",
            "Apto para Machine Learning",
            "Compatible con Stable Diffusion",
        ],
        "seller_id": SELLERS["voltage"]["id"],
        "seller_username": SELLERS["voltage"]["username"],
        "seller_meta": SELLERS["voltage"],
        "stock": 1,
        "active": True,
        "created_at": date(2026, 4, 28),
        "reviews": [
            {
                "id": "rv-201-1",
                "reviewer_username": "torch_lord",
                "rating": 5,
                "performance_score": 5,
                "accuracy_score": 5,
                "comment": "Carga modelos de 13B localmente sin ningún problema.",
                "date": date(2026, 5, 10),
            },
        ],
    },
    {
        "id": "p-202",
        "title": "AMD Radeon RX 7900 XTX",
        "category": "GPU",
        "price": Decimal("689.00"),
        "original_price": None,
        "description": (
            "Usada para experimentación con ROCm. Estable a voltajes de fábrica. "
            "Incluye caja original."
        ),
        "thumbnail_url": placeholder("RX 7900 XTX", "0c0a14"),
        "gallery_urls": [placeholder("7900XTX", "1e293b")],
        "condition": "Good",
        "performance_specs": {
            "gpu": "AMD Radeon RX 7900 XTX",
            "vramGb": 24,
            "cpuBoostGhz": 2.5,
            "benchmarkScore": 29800,
            "benchmarkName": "3DMark Time Spy",
        },
        "physical_condition": {
            "cosmeticGrade": "B",
            "hoursOfUse": 3100,
            "hasOriginalBox": True,
            "hasOriginalAccessories": False,
            "notes": "Polvo leve en el interior, limpiado. Pequeño arañazo en la placa trasera.",
        },
        "diagnostic_screenshots": [
            {
                "id": "d-202-1",
                "tool": "GPU-Z",
                "caption": "GPU-Z — Navi 31 verificado",
                "imageUrl": placeholder("GPU-Z Navi31", "1e293b"),
            },
        ],
        "lifecycle": {
            "manufacturedYear": 2023,
            "yearsOfUse": 2,
            "previousOwners": 2,
            "repairs": [],
        },
        "tech_tags": [
            "Listo para inferencia LLM",
            "Apto para Machine Learning",
            "Compatible con Stable Diffusion",
        ],
        "seller_id": SELLERS["nullptr"]["id"],
        "seller_username": SELLERS["nullptr"]["username"],
        "seller_meta": SELLERS["nullptr"],
        "stock": 1,
        "active": True,
        "created_at": date(2026, 5, 2),
        "reviews": [],
    },
]
