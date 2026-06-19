"""Laptop fixtures."""
from __future__ import annotations

from datetime import date
from decimal import Decimal

from .sellers import SELLERS, placeholder

LAPTOPS: list[dict] = [
    {
        "id": "p-101",
        "title": "ThinkPad X1 Carbon Gen 11 — Dev Edition",
        "category": "Laptop",
        "price": Decimal("1149.00"),
        "original_price": Decimal("2199.00"),
        "description": (
            "Chasis de fibra de carbono, compatible con Linux. Usado como máquina "
            "principal de IDE para servicios backend en Go. Excelentes temperaturas "
            "y curva de ventilador casi silenciosa."
        ),
        "thumbnail_url": placeholder("ThinkPad X1 Gen 11", "0c0a14"),
        "gallery_urls": [
            placeholder("X1 Frontal", "0c0a14"),
            placeholder("X1 Teclado", "111827"),
            placeholder("X1 Puertos", "1f2937"),
        ],
        "condition": "Excellent",
        "performance_specs": {
            "cpu": "Intel Core i7-1365U vPro",
            "cpuCores": 10,
            "cpuThreads": 12,
            "cpuBoostGhz": 5.2,
            "ramGb": 32,
            "ramSpeedMhz": 6400,
            "ramType": "LPDDR5",
            "storageGb": 1024,
            "storageType": "NVMe",
            "readSpeedMbs": 7100,
            "writeSpeedMbs": 6200,
            "benchmarkScore": 14820,
            "benchmarkName": "Cinebench R23 Multi",
            "displayInches": 14,
            "displayHz": 60,
            "displayResolution": "2240x1400",
        },
        "physical_condition": {
            "cosmeticGrade": "A",
            "batteryHealthPct": 94,
            "cycleCount": 142,
            "hoursOfUse": 1820,
            "hasOriginalBox": True,
            "hasOriginalAccessories": True,
            "notes": "Sin golpes ni arañazos. Protector de pantalla desde el primer día.",
        },
        "diagnostic_screenshots": [
            {
                "id": "d-101-1",
                "tool": "CPU-Z",
                "caption": "Validación de CPU — i7-1365U @ boost 5.2GHz",
                "imageUrl": placeholder("Informe CPU-Z", "1e293b"),
            },
            {
                "id": "d-101-2",
                "tool": "BatteryReport",
                "caption": "Informe de batería — 94% de capacidad de diseño",
                "imageUrl": placeholder("Informe Bateria", "1e293b"),
            },
            {
                "id": "d-101-3",
                "tool": "CrystalDiskInfo",
                "caption": "NVMe SMART — 0 sectores reasignados",
                "imageUrl": placeholder("CrystalDiskInfo", "1e293b"),
            },
        ],
        "lifecycle": {
            "manufacturedYear": 2023,
            "yearsOfUse": 1.5,
            "previousOwners": 1,
            "repairs": [
                {
                    "id": "r-101-1",
                    "date": "2024-08-12",
                    "description": "Sustitución de teclado bajo garantía Lenovo",
                    "performedBy": "Authorized Service",
                }
            ],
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
        "created_at": date(2026, 4, 1),
        "reviews": [
            {
                "id": "rv-101-1",
                "reviewer_username": "ada_runs",
                "rating": 5,
                "performance_score": 5,
                "accuracy_score": 5,
                "comment": (
                    "Las specs coincidieron exactamente. Compiló un workspace de "
                    "Rust en 38s en el primer arranque."
                ),
                "date": date(2026, 4, 21),
            },
            {
                "id": "rv-101-2",
                "reviewer_username": "k8s_kid",
                "rating": 4,
                "performance_score": 5,
                "accuracy_score": 4,
                "comment": (
                    "La batería llegó al 93% real — suficientemente cerca. "
                    "Todo lo demás, perfecto."
                ),
                "date": date(2026, 3, 15),
            },
        ],
    },
    {
        "id": "p-102",
        "title": "MacBook Pro 14\" M3 Pro — 36GB",
        "category": "Laptop",
        "price": Decimal("1799.00"),
        "original_price": Decimal("2899.00"),
        "description": (
            "Usado para desarrollo iOS + Swift. Configuración de tapa cerrada "
            "durante ~6 meses, por lo que el teclado está prácticamente sin uso. "
            "Incluye cargador original de 96W."
        ),
        "thumbnail_url": placeholder("MBP 14 M3 Pro", "0c0a14"),
        "gallery_urls": [
            placeholder("MBP Frontal", "0c0a14"),
            placeholder("MBP Teclado", "1e293b"),
        ],
        "condition": "Like New",
        "performance_specs": {
            "cpu": "Apple M3 Pro (11 núcleos)",
            "cpuCores": 11,
            "cpuThreads": 11,
            "cpuBoostGhz": 4.05,
            "gpu": "Apple M3 Pro (GPU 14 núcleos)",
            "vramGb": 36,
            "ramGb": 36,
            "ramSpeedMhz": 6400,
            "ramType": "LPDDR5",
            "storageGb": 1024,
            "storageType": "NVMe",
            "readSpeedMbs": 5100,
            "writeSpeedMbs": 5300,
            "benchmarkScore": 15860,
            "benchmarkName": "Cinebench R23 Multi",
            "displayInches": 14.2,
            "displayHz": 120,
            "displayResolution": "3024x1964",
        },
        "physical_condition": {
            "cosmeticGrade": "A",
            "batteryHealthPct": 97,
            "cycleCount": 41,
            "hoursOfUse": 920,
            "hasOriginalBox": True,
            "hasOriginalAccessories": True,
        },
        "diagnostic_screenshots": [
            {
                "id": "d-102-1",
                "tool": "HWiNFO",
                "caption": "Resumen del sistema — M3 Pro / 36GB unificada",
                "imageUrl": placeholder("Informe HWiNFO", "1e293b"),
            },
            {
                "id": "d-102-2",
                "tool": "BatteryReport",
                "caption": "coconutBattery — 97% / 41 ciclos",
                "imageUrl": placeholder("coconutBattery", "1e293b"),
            },
        ],
        "lifecycle": {
            "manufacturedYear": 2024,
            "yearsOfUse": 0.8,
            "previousOwners": 1,
            "repairs": [],
        },
        "tech_tags": [
            "Apto para Machine Learning",
            "Editor fluido",
            "Compatible con IDEs pesados",
            "Compilación Rápida",
        ],
        "seller_id": SELLERS["voltage"]["id"],
        "seller_username": SELLERS["voltage"]["username"],
        "seller_meta": SELLERS["voltage"],
        "stock": 1,
        "active": True,
        "created_at": date(2026, 4, 22),
        "reviews": [
            {
                "id": "rv-102-1",
                "reviewer_username": "swift_lee",
                "rating": 5,
                "performance_score": 5,
                "accuracy_score": 5,
                "comment": (
                    "Prácticamente nuevo. Las compilaciones de Xcode vuelan. "
                    "El vendedor es muy meticuloso."
                ),
                "date": date(2026, 5, 4),
            },
        ],
    },
    {
        "id": "p-103",
        "title": "Framework 16 — AMD Ryzen 7 7840HS",
        "category": "Laptop",
        "price": Decimal("1320.00"),
        "original_price": None,
        "description": (
            "Modular y Linux primero. Viene con tarjetas de expansión adicionales "
            "(2x USB-C, 1x HDMI, 1x SD). Ideal para los que usan NixOS o Arch."
        ),
        "thumbnail_url": placeholder("Framework 16", "0c0a14"),
        "gallery_urls": [placeholder("Framework Modulos", "1e293b")],
        "condition": "Excellent",
        "performance_specs": {
            "cpu": "AMD Ryzen 7 7840HS",
            "cpuCores": 8,
            "cpuThreads": 16,
            "cpuBoostGhz": 5.1,
            "gpu": "Radeon 780M (integrada)",
            "ramGb": 64,
            "ramSpeedMhz": 5600,
            "ramType": "DDR5",
            "storageGb": 2048,
            "storageType": "NVMe",
            "readSpeedMbs": 6800,
            "writeSpeedMbs": 5500,
            "benchmarkScore": 16210,
            "benchmarkName": "Cinebench R23 Multi",
            "displayInches": 16,
            "displayHz": 165,
            "displayResolution": "2560x1600",
        },
        "physical_condition": {
            "cosmeticGrade": "A",
            "batteryHealthPct": 91,
            "cycleCount": 220,
            "hoursOfUse": 2400,
            "hasOriginalBox": True,
            "hasOriginalAccessories": True,
            "notes": "Micro-arañazo diminuto cerca del trackpad, solo visible en cierto ángulo.",
        },
        "diagnostic_screenshots": [
            {
                "id": "d-103-1",
                "tool": "AIDA64",
                "caption": "AIDA64 — diagnóstico completo del sistema",
                "imageUrl": placeholder("Informe AIDA64", "1e293b"),
            },
        ],
        "lifecycle": {
            "manufacturedYear": 2024,
            "yearsOfUse": 1.2,
            "previousOwners": 1,
            "repairs": [
                {
                    "id": "r-103-1",
                    "date": "2025-02-04",
                    "description": (
                        "Sustitución de tarjeta de expansión USB-C izquierda "
                        "(mantenimiento por el usuario)"
                    ),
                    "performedBy": "Self",
                }
            ],
        },
        "tech_tags": [
            "Ideal para Docker",
            "Apto para Machine Learning",
            "Compatible con IDEs pesados",
            "Editor fluido",
            "Compilación Rápida",
        ],
        "seller_id": SELLERS["silicon"]["id"],
        "seller_username": SELLERS["silicon"]["username"],
        "seller_meta": SELLERS["silicon"],
        "stock": 1,
        "active": True,
        "created_at": date(2026, 4, 12),
        "reviews": [
            {
                "id": "rv-103-1",
                "reviewer_username": "nix_pilled",
                "rating": 5,
                "performance_score": 5,
                "accuracy_score": 5,
                "comment": "Descripción honesta. NixOS funcionó de fábrica.",
                "date": date(2026, 4, 30),
            },
        ],
    },
]
