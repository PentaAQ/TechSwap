from django.urls import path

from . import views

urlpatterns = [
    path("", views.demand_list, name="demand-list"),
]
