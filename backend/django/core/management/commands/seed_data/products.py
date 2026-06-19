"""Seed product fixtures, split per-category for readability."""
from __future__ import annotations

from .products_laptops import LAPTOPS
from .products_gpus import GPUS
from .products_cpus import CPUS
from .products_ssds import SSDS
from .products_rams import RAMS

PRODUCTS: list[dict] = [*LAPTOPS, *GPUS, *CPUS, *SSDS, *RAMS]
