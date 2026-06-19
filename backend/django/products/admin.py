from django.contrib import admin

from .models import Product, Review


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "category", "price", "active", "created_at")
    list_filter = ("category", "condition", "active")
    search_fields = ("id", "title", "description", "seller_username")


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("id", "product", "reviewer_username", "rating", "date")
    list_filter = ("rating",)
