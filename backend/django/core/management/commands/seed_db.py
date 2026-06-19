"""Populate the Django database with the same data the frontend used to seed
from ``mockData.ts``. Idempotent: existing products / transactions / demand
items are wiped and re-created.

Usage: ``python manage.py seed_db``
"""
from __future__ import annotations

from datetime import date

from django.core.management.base import BaseCommand
from django.db import transaction

from demand.models import DemandItem
from products.models import Product, Review
from transactions.models import Transaction

from .seed_data import DEMAND, PRODUCTS, TRANSACTIONS


class Command(BaseCommand):
    help = "Seed the marketplace database with the original mockData fixtures."

    def handle(self, *args, **options):
        with transaction.atomic():
            Review.objects.all().delete()
            Product.objects.all().delete()
            Transaction.objects.all().delete()
            DemandItem.objects.all().delete()

            for product in PRODUCTS:
                reviews = product.pop("reviews", [])
                Product.objects.create(**product)
                for review in reviews:
                    Review.objects.create(product_id=product["id"], **review)

            for tx in TRANSACTIONS:
                Transaction.objects.create(**tx)

            for item in DEMAND:
                DemandItem.objects.create(**item)

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {len(PRODUCTS)} products, {len(TRANSACTIONS)} transactions, "
                f"{len(DEMAND)} demand items."
            )
        )


__all__ = ["Command", "date"]
