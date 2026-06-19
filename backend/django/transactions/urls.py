from django.urls import path

from . import views

urlpatterns = [
    path("", views.transaction_list, name="transaction-list"),
    path("<str:pk>/", views.transaction_detail, name="transaction-detail"),
    path("<str:pk>/ship/", views.transaction_ship, name="transaction-ship"),
    path("<str:pk>/confirm/", views.transaction_confirm, name="transaction-confirm"),
    path("<str:pk>/verify/", views.transaction_verify, name="transaction-verify"),
    path("<str:pk>/dispute/", views.transaction_dispute, name="transaction-dispute"),
    path(
        "<str:pk>/review-submitted/",
        views.transaction_review_marker,
        name="transaction-review-marker",
    ),
]
