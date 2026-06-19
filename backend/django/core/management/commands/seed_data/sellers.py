"""Embedded seller metadata. Each product carries a snapshot of the seller's
trust info so the marketplace can render without an extra service hop."""
from __future__ import annotations

SELLERS: dict[str, dict] = {
    "hexcore": {
        "id": "u-001",
        "username": "hexcore_dev",
        "avatarUrl": (
            "https://api.dicebear.com/9.x/identicon/svg?"
            "seed=hexcore_dev&backgroundColor=10b981"
        ),
        "trustBadges": ["Pro Tech", "Verified"],
        "fulfillmentRatePct": 98.4,
        "cancellationRatePct": 1.1,
        "technicalTrustScore": 94,
        "totalSales": 142,
        "memberSince": "2022-03-10",
    },
    "silicon": {
        "id": "u-002",
        "username": "silicon_lab",
        "avatarUrl": (
            "https://api.dicebear.com/9.x/identicon/svg?"
            "seed=silicon_lab&backgroundColor=06b6d4"
        ),
        "trustBadges": ["Verified", "Top Seller"],
        "fulfillmentRatePct": 96.2,
        "cancellationRatePct": 2.6,
        "technicalTrustScore": 88,
        "totalSales": 89,
        "memberSince": "2021-11-02",
    },
    "nullptr": {
        "id": "u-003",
        "username": "nullptr",
        "avatarUrl": (
            "https://api.dicebear.com/9.x/identicon/svg?"
            "seed=nullptr&backgroundColor=8b5cf6"
        ),
        "trustBadges": ["OG Builder"],
        "fulfillmentRatePct": 92.0,
        "cancellationRatePct": 4.3,
        "technicalTrustScore": 79,
        "totalSales": 31,
        "memberSince": "2020-06-22",
    },
    "voltage": {
        "id": "u-004",
        "username": "voltage_co",
        "avatarUrl": (
            "https://api.dicebear.com/9.x/identicon/svg?"
            "seed=voltage_co&backgroundColor=f59e0b"
        ),
        "trustBadges": ["Pro Tech", "Verified", "Top Seller"],
        "fulfillmentRatePct": 99.1,
        "cancellationRatePct": 0.4,
        "technicalTrustScore": 97,
        "totalSales": 311,
        "memberSince": "2019-09-14",
    },
}


def placeholder(label: str, color: str = "0f172a") -> str:
    from urllib.parse import quote

    return f"https://placehold.co/800x500/{color}/e2e8f0?text={quote(label)}"
