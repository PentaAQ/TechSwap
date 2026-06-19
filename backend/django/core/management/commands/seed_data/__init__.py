"""Aggregated seed-data exports.

The fixture data is split across several modules so each file stays small and
focused on one concern. ``seed_db`` imports ``PRODUCTS``, ``DEMAND`` and
``TRANSACTIONS`` from this package.
"""
from .demand import DEMAND
from .products import PRODUCTS
from .transactions import TRANSACTIONS

__all__ = ["DEMAND", "PRODUCTS", "TRANSACTIONS"]
