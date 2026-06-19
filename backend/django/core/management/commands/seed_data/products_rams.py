"""RAM kit fixtures."""
from __future__ import annotations

from datetime import date
from decimal import Decimal

from .sellers import SELLERS, placeholder

RAMS: list[dict] = [
    {
        "id": "p-501",
        "title": "G.Skill Trident Z5 RGB — 64GB (2x32) DDR5-6400 CL32",
        "category": "RAM",
        "price": Decimal("219.00"),
        "original_price": Decimal("329.00"),
        "description": (
            "Perfiles EXPO + XMP estables. Probado 12h con MemTest86 — cero errores."
        ),
        "thumbnail_url": placeholder("TridentZ5 64GB", "0c0a14"),
        "gallery_urls": [placeholder("TridentZ5", "1e293b")],
        "condition": "Like New",
        "performance_specs": {
            "ramGb": 64,
            "ramSpeedMhz": 6400,
            "ramType": "DDR5",
        },
        "physical_condition": {
            "cosmeticGrade": "A",
            "hoursOfUse": 800,
            "hasOriginalBox": True,
            "hasOriginalAccessories": False,
        },
        "diagnostic_screenshots": [
            {
                "id": "d-501-1",
                "tool": "CPU-Z",
                "caption": "CPU-Z SPD — DDR5-6400 CL32-39-39-102",
                "imageUrl": placeholder("CPU-Z SPD", "1e293b"),
            },
        ],
        "lifecycle": {
            "manufacturedYear": 2024,
            "yearsOfUse": 0.6,
            "previousOwners": 1,
            "repairs": [],
        },
        "tech_tags": [
            "Cargas de trabajo masivas",
            "Alta frecuencia",
            "Apto para Machine Learning",
        ],
        "seller_id": SELLERS["hexcore"]["id"],
        "seller_username": SELLERS["hexcore"]["username"],
        "seller_meta": SELLERS["hexcore"],
        "stock": 1,
        "active": True,
        "created_at": date(2026, 5, 1),
        "reviews": [
            {
                "id": "rv-501-1",
                "reviewer_username": "ramoverclocker",
                "rating": 5,
                "performance_score": 5,
                "accuracy_score": 5,
                "comment": "Arrancó a la velocidad anunciada al primer intento en placa AM5.",
                "date": date(2026, 5, 19),
            },
        ],
    },
    {
        "id": "p-502",
        "title": "Corsair Vengeance SODIMM — 64GB (2x32) DDR5-5600",
        "category": "RAM",
        "price": Decimal("199.00"),
        "original_price": None,
        "description": (
            "Kit SODIMM para portátiles o mini-PCs. Retirado de un Framework 16 al "
            "hacer upgrade."
        ),
        "thumbnail_url": placeholder("Corsair SODIMM 64GB", "0c0a14"),
        "gallery_urls": [placeholder("SODIMM", "1e293b")],
        "condition": "Excellent",
        "performance_specs": {
            "ramGb": 64,
            "ramSpeedMhz": 5600,
            "ramType": "DDR5",
        },
        "physical_condition": {
            "cosmeticGrade": "A",
            "hoursOfUse": 1200,
            "hasOriginalBox": False,
            "hasOriginalAccessories": False,
        },
        "diagnostic_screenshots": [
            {
                "id": "d-502-1",
                "tool": "HWiNFO",
                "caption": "HWiNFO — lectura SPD del módulo SODIMM",
                "imageUrl": placeholder("HWiNFO SODIMM", "1e293b"),
            },
        ],
        "lifecycle": {
            "manufacturedYear": 2024,
            "yearsOfUse": 1,
            "previousOwners": 1,
            "repairs": [],
        },
        "tech_tags": ["Cargas de trabajo masivas", "Apto para Machine Learning"],
        "seller_id": SELLERS["silicon"]["id"],
        "seller_username": SELLERS["silicon"]["username"],
        "seller_meta": SELLERS["silicon"],
        "stock": 1,
        "active": True,
        "created_at": date(2026, 5, 6),
        "reviews": [],
    },
]
