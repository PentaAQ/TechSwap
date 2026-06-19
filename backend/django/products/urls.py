from django.urls import path

from . import upload_views, views

urlpatterns = [
    path("uploads/", upload_views.upload_file, name="product-upload"),
    path("", views.product_list, name="product-list"),
    path("<str:pk>/", views.product_detail, name="product-detail"),
    path("<str:pk>/reviews/", views.review_list, name="product-reviews"),
]
