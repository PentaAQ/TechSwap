"""CPU fixtures."""
from __future__ import annotations

from datetime import date
from decimal import Decimal

from .sellers import SELLERS, placeholder

CPUS: list[dict] = [
    {
        "id": "p-301",
        "title": "AMD Ryzen 9 7950X3D",
        "category": "CPU",
        "price": Decimal("449.00"),
        "original_price": Decimal("699.00"),
        "description": (
            "Retirado de una estación de trabajo. Nunca overclockeado — solo PBO "
            "Curve Optimizer (-25 todos los núcleos). IHS completamente plano, sin doblarse."
        ),
        "thumbnail_url": placeholder("Ryzen 9 7950X3D", "0c0a14"),
        "gallery_urls": [
            placeholder("CPU Superior", "1e293b"),
            placeholder("CPU Pines", "1f2937"),
        ],
        "condition": "Like New",
        "performance_specs": {
            "cpu": "AMD Ryzen 9 7950X3D",
            "cpuCores": 16,
            "cpuThreads": 32,
            "cpuBoostGhz": 5.7,
            "benchmarkScore": 38900,
            "benchmarkName": "Cinebench R23 Multi",
        },
        "physical_condition": {
            "cosmeticGrade": "A",
            "hoursOfUse": 1500,
            "hasOriginalBox": False,
            "hasOriginalAccessories": False,
        },
        "diagnostic_screenshots": [
            {
                "id": "d-301-1",
                "tool": "CPU-Z",
                "caption": "CPU-Z — 7950X3D verificado, stepping B2",
                "imageUrl": placeholder("CPU-Z 7950X3D", "1e293b"),
            },
            {
                "id": "d-301-2",
                "tool": "Cinebench",
                "caption": "Cinebench R23 — 38.900 multi",
                "imageUrl": placeholder("Cinebench", "1e293b"),
            },
        ],
        "lifecycle": {
            "manufacturedYear": 2023,
            "yearsOfUse": 1.0,
            "previousOwners": 1,
            "repairs": [],
        },
        "tech_tags": [
            "Compilación Rápida",
            "Ideal para Docker",
            "Apto para Machine Learning",
            "Compatible con IDEs pesados",
        ],
        "seller_id": SELLERS["hexcore"]["id"],
        "seller_username": SELLERS["hexcore"]["username"],
        "seller_meta": SELLERS["hexcore"],
        "stock": 1,
        "active": True,
        "created_at": date(2026, 4, 18),
        "reviews": [
            {
                "id": "rv-301-1",
                "reviewer_username": "compile_queen",
                "rating": 5,
                "performance_score": 5,
                "accuracy_score": 5,
                "comment": "Cinebench coincidió dentro del 1%. Vendedor honesto.",
                "date": date(2026, 5, 15),
            },
        ],
    },
    {
        "id": "p-302",
        "title": "Intel Core i9-13900K",
        "category": "CPU",
        "price": Decimal("339.00"),
        "original_price": None,
        "description": (
            "Procesador en buen estado, nunca overclockeado. Estable con el perfil "
            "Intel predeterminado. Incluye captura de pantalla de 6h de Prime95 "
            "small FFTs como prueba de estabilidad."
        ),
        "thumbnail_url": placeholder("i9-13900K", "0c0a14"),
        "gallery_urls": [placeholder("13900K", "1e293b")],
        "condition": "Excellent",
        "performance_specs": {
            "cpu": "Intel Core i9-13900K",
            "cpuCores": 24,
            "cpuThreads": 32,
            "cpuBoostGhz": 5.8,
            "benchmarkScore": 38200,
            "benchmarkName": "Cinebench R23 Multi",
        },
        "physical_condition": {
            "cosmeticGrade": "A",
            "hoursOfUse": 2100,
            "hasOriginalBox": True,
            "hasOriginalAccessories": False,
        },
        "diagnostic_screenshots": [
            {
                "id": "d-302-1",
                "tool": "HWiNFO",
                "caption": "HWiNFO — sin indicadores de degradación",
                "imageUrl": placeholder("HWiNFO 13900K", "1e293b"),
            },
        ],
        "lifecycle": {
            "manufacturedYear": 2023,
            "yearsOfUse": 1.4,
            "previousOwners": 1,
            "repairs": [],
        },
        "tech_tags": [
            "Compilación Rápida",
            "Ideal para Docker",
            "Compatible con IDEs pesados",
        ],
        "seller_id": SELLERS["silicon"]["id"],
        "seller_username": SELLERS["silicon"]["username"],
        "seller_meta": SELLERS["silicon"],
        "stock": 1,
        "active": True,
        "created_at": date(2026, 5, 5),
        "reviews": [],
    },
]
