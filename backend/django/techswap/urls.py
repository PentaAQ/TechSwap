from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def health(_request):
    return JsonResponse({"service": "techswap-products", "status": "ok"})


urlpatterns = [
    path("", health),
    path("admin/", admin.site.urls),
    path("api/products/", include("products.urls")),
    path("api/transactions/", include("transactions.urls")),
    path("api/demand/", include("demand.urls")),
    # GET /metrics para Prometheus (Nginx no enruta esta ruta: solo es interna).
    path("", include("django_prometheus.urls")),
]

if settings.DEBUG or settings.SERVE_MEDIA:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
