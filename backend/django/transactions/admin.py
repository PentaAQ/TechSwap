from django.contrib import admin

from .models import Transaction


@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "product_id",
        "current_status",
        "buyer_username",
        "seller_username",
        "amount",
        "created_at",
    )
    list_filter = ("current_status",)
    search_fields = ("id", "product_id", "buyer_username", "seller_username")
