"""Cache-aside del catálogo con degradación elegante.

- ``cache_get`` / ``cache_set`` nunca lanzan excepciones: si Redis está caído o
  lento (timeout de 250 ms en settings.CACHES), se registra el error y la vista
  sigue leyendo de PostgreSQL. La tienda funciona más lenta, pero sin 500.
- Invalidación por versión: todas las claves del catálogo incluyen
  ``products:version``. ``bump_products_version()`` la incrementa y deja
  obsoletas de una vez todas las entradas (listados con cualquier filtro y
  detalles), sin tener que buscar y borrar claves. Las entradas viejas expiran
  solas por TTL.
"""
from __future__ import annotations

import hashlib
import logging
from typing import Any

from django.conf import settings
from django.core.cache import cache
from prometheus_client import Counter

logger = logging.getLogger(__name__)

VERSION_KEY = "products:version"

CACHE_REQUESTS = Counter(
    "techswap_product_cache",
    "Consultas a la caché del catálogo por resultado (hit, miss o error de Redis).",
    ["result"],
)


def _version() -> int | None:
    """Versión actual del catálogo, o None si Redis no está disponible."""
    try:
        version = cache.get(VERSION_KEY)
        if version is None:
            cache.add(VERSION_KEY, 1, timeout=None)
            version = cache.get(VERSION_KEY) or 1
        return int(version)
    except Exception as exc:  # noqa: BLE001 - cualquier fallo de Redis degrada a "sin caché"
        logger.warning("Caché no disponible (%s): se lee de PostgreSQL", exc.__class__.__name__)
        return None


def product_list_key(query_params) -> str | None:
    """Clave del listado: versión + todos los filtros de la URL, ordenados."""
    version = _version()
    if version is None:
        return None
    items = sorted((k, v) for k in query_params for v in query_params.getlist(k))
    digest = hashlib.sha1(repr(items).encode("utf-8")).hexdigest()[:16]
    return f"products:v{version}:list:{digest}"


def product_detail_key(pk: str) -> str | None:
    version = _version()
    if version is None:
        return None
    return f"products:v{version}:detail:{pk}"


def cache_get(key: str | None) -> Any | None:
    if key is None:
        CACHE_REQUESTS.labels("error").inc()
        return None
    try:
        value = cache.get(key)
    except Exception as exc:  # noqa: BLE001
        logger.warning("Error leyendo caché (%s)", exc.__class__.__name__)
        CACHE_REQUESTS.labels("error").inc()
        return None
    CACHE_REQUESTS.labels("hit" if value is not None else "miss").inc()
    return value


def cache_set(key: str | None, value: Any) -> None:
    if key is None:
        return
    try:
        cache.set(key, value, timeout=settings.PRODUCT_CACHE_TTL)
    except Exception as exc:  # noqa: BLE001
        logger.warning("Error escribiendo caché (%s)", exc.__class__.__name__)


def bump_products_version() -> None:
    """Invalida todo el catálogo en caché (crear/editar/borrar producto, stock,
    reseñas, reputación del vendedor). Si Redis está caído no hace nada: las
    entradas que quedaran viejas expiran por TTL (como máximo 60 s)."""
    try:
        try:
            cache.incr(VERSION_KEY)
        except ValueError:  # la clave aún no existe
            cache.set(VERSION_KEY, 2, timeout=None)
    except Exception as exc:  # noqa: BLE001
        logger.warning("No se pudo invalidar la caché (%s)", exc.__class__.__name__)
