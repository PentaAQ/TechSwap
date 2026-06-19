"""SSD fixtures."""
from __future__ import annotations

from datetime import date
from decimal import Decimal

from .sellers import SELLERS, placeholder

SSDS: list[dict] = [
    {
        "id": "p-401",
        "title": "Samsung 990 Pro 2TB NVMe",
        "category": "SSD",
        "price": Decimal("159.00"),
        "original_price": Decimal("229.00"),
        "description": (
            "Usado como unidad del sistema operativo. SMART completamente limpio. "
            "Firmware actualizado (4B2QJXD7)."
        ),
        "thumbnail_url": placeholder("990 Pro 2TB", "0c0a14"),
        "gallery_urls": [placeholder("990 Pro", "1e293b")],
        "condition": "Excellent",
        "performance_specs": {
            "storageGb": 2048,
            "storageType": "NVMe",
            "readSpeedMbs": 7450,
            "writeSpeedMbs": 6900,
            "tbwWritten": 84,
            "tbwRated": 1200,
        },
        "physical_condition": {
            "cosmeticGrade": "A",
            "hoursOfUse": 1820,
            "hasOriginalBox": False,
            "hasOriginalAccessories": False,
        },
        "diagnostic_screenshots": [
            {
                "id": "d-401-1",
                "tool": "CrystalDiskInfo",
                "caption": "CrystalDiskInfo — 100% de salud, 84 TBW escritos",
                "imageUrl": placeholder("CDI 990Pro", "1e293b"),
            },
        ],
        "lifecycle": {
            "manufacturedYear": 2024,
            "yearsOfUse": 1,
            "previousOwners": 1,
            "repairs": [],
        },
        "tech_tags": ["I/O ultrarrápida", "Desgaste mínimo", "Durabilidad saludable"],
        "seller_id": SELLERS["hexcore"]["id"],
        "seller_username": SELLERS["hexcore"]["username"],
        "seller_meta": SELLERS["hexcore"],
        "stock": 1,
        "active": True,
        "created_at": date(2026, 4, 25),
        "reviews": [
            {
                "id": "rv-401-1",
                "reviewer_username": "diskbench",
                "rating": 5,
                "performance_score": 5,
                "accuracy_score": 5,
                "comment": "Velocidades anunciadas confirmadas exactamente en CrystalDiskMark.",
                "date": date(2026, 5, 12),
            },
        ],
    },
    {
        "id": "p-402",
        "title": "WD Black SN850X 1TB",
        "category": "SSD",
        "price": Decimal("89.00"),
        "original_price": None,
        "description": (
            "Unidad de repuesto, uso muy ligero. Excelente para bibliotecas de "
            "juegos o disco de scratch."
        ),
        "thumbnail_url": placeholder("SN850X 1TB", "0c0a14"),
        "gallery_urls": [placeholder("SN850X", "1e293b")],
        "condition": "Like New",
        "performance_specs": {
            "storageGb": 1024,
            "storageType": "NVMe",
            "readSpeedMbs": 7300,
            "writeSpeedMbs": 6300,
            "tbwWritten": 12,
            "tbwRated": 600,
        },
        "physical_condition": {
            "cosmeticGrade": "A",
            "hoursOfUse": 220,
            "hasOriginalBox": True,
            "hasOriginalAccessories": False,
        },
        "diagnostic_screenshots": [
            {
                "id": "d-402-1",
                "tool": "CrystalDiskInfo",
                "caption": "CrystalDiskInfo — 100% de salud, 12 TBW escritos",
                "imageUrl": placeholder("CDI SN850X", "1e293b"),
            },
        ],
        "lifecycle": {
            "manufacturedYear": 2025,
            "yearsOfUse": 0.4,
            "previousOwners": 1,
            "repairs": [],
        },
        "tech_tags": ["I/O ultrarrápida", "Desgaste mínimo", "Durabilidad saludable"],
        "seller_id": SELLERS["voltage"]["id"],
        "seller_username": SELLERS["voltage"]["username"],
        "seller_meta": SELLERS["voltage"],
        "stock": 1,
        "active": True,
        "created_at": date(2026, 5, 8),
        "reviews": [],
    },
    {
        "id": "p-403",
        "title": "Crucial T700 4TB Gen5 NVMe",
        "category": "SSD",
        "price": Decimal("369.00"),
        "original_price": None,
        "description": (
            "Monstruo PCIe Gen5. Usado en un equipo de creación de contenido. "
            "Escrituras sostenidas masivas."
        ),
        "thumbnail_url": placeholder("Crucial T700 4TB", "0c0a14"),
        "gallery_urls": [placeholder("T700", "1e293b")],
        "condition": "Good",
        "performance_specs": {
            "storageGb": 4096,
            "storageType": "NVMe",
            "readSpeedMbs": 12400,
            "writeSpeedMbs": 11800,
            "tbwWritten": 410,
            "tbwRated": 2400,
        },
        "physical_condition": {
            "cosmeticGrade": "B",
            "hoursOfUse": 4600,
            "hasOriginalBox": False,
            "hasOriginalAccessories": False,
            "notes": "Sin disipador — el comprador debe usar el de su placa base.",
        },
        "diagnostic_screenshots": [
            {
                "id": "d-403-1",
                "tool": "CrystalDiskInfo",
                "caption": "CrystalDiskInfo — 96% de salud, 410 TBW escritos",
                "imageUrl": placeholder("CDI T700", "1e293b"),
            },
        ],
        "lifecycle": {
            "manufacturedYear": 2023,
            "yearsOfUse": 1.6,
            "previousOwners": 1,
            "repairs": [],
        },
        "tech_tags": ["I/O ultrarrápida", "Durabilidad saludable"],
        "seller_id": SELLERS["nullptr"]["id"],
        "seller_username": SELLERS["nullptr"]["username"],
        "seller_meta": SELLERS["nullptr"],
        "stock": 1,
        "active": True,
        "created_at": date(2026, 4, 15),
        "reviews": [],
    },
]
