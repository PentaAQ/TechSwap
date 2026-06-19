"""Multipart file uploads for listing photos and diagnostic screenshots."""
from __future__ import annotations

import uuid
from pathlib import Path

from django.conf import settings
from rest_framework import status
from rest_framework.decorators import api_view, parser_classes
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response

MAX_BYTES = 5 * 1024 * 1024
ALLOWED_IMAGE = {"image/jpeg", "image/png", "image/webp", "image/gif"}
ALLOWED_DIAGNOSTIC = ALLOWED_IMAGE | {"text/html", "application/pdf"}

TOOL_HINTS = (
    ("CPU-Z", ("cpu-z", "cpuz")),
    ("GPU-Z", ("gpu-z", "gpuz")),
    ("CrystalDiskInfo", ("crystaldisk", "cdi")),
    ("HWiNFO", ("hwinfo",)),
    ("AIDA64", ("aida64", "aida")),
    ("Cinebench", ("cinebench",)),
    ("3DMark", ("3dmark",)),
    ("BatteryReport", ("battery", "bateria", "informebateria")),
)


def _infer_tool(filename: str) -> str:
    lower = filename.lower()
    for tool, hints in TOOL_HINTS:
        if any(h in lower for h in hints):
            return tool
    return "CPU-Z"


@api_view(["POST"])
@parser_classes([MultiPartParser])
def upload_file(request):
    user = getattr(request, "user", None)
    if not user or not getattr(user, "is_authenticated", False):
        raise PermissionDenied("Debes iniciar sesión para subir archivos.")
    if user.role != "seller":
        raise PermissionDenied("Solo vendedores pueden subir evidencia de publicaciones.")

    uploaded = request.FILES.get("file")
    if not uploaded:
        raise ValidationError("No se recibió ningún archivo.")

    kind = (request.data.get("kind") or "photo").strip().lower()
    if kind not in ("photo", "diagnostic"):
        raise ValidationError("El tipo de archivo debe ser 'photo' o 'diagnostic'.")

    if uploaded.size > MAX_BYTES:
        raise ValidationError("El archivo supera el límite de 5 MB.")

    content_type = (uploaded.content_type or "").split(";")[0].strip().lower()
    allowed = ALLOWED_DIAGNOSTIC if kind == "diagnostic" else ALLOWED_IMAGE
    if content_type not in allowed:
        raise ValidationError(
            f"Tipo de archivo no permitido ({content_type}). "
            "Usa imágenes JPG/PNG/WebP o HTML para informes de batería."
        )

    ext = Path(uploaded.name).suffix.lower() or ".bin"
    if ext not in (".jpg", ".jpeg", ".png", ".webp", ".gif", ".html", ".pdf"):
        ext = ".jpg" if content_type.startswith("image/") else ".bin"

    subdir = "diagnostics" if kind == "diagnostic" else "photos"
    dest_dir = Path(settings.MEDIA_ROOT) / "listings" / subdir
    dest_dir.mkdir(parents=True, exist_ok=True)

    filename = f"{uuid.uuid4().hex}{ext}"
    dest_path = dest_dir / filename

    with dest_path.open("wb") as out:
        for chunk in uploaded.chunks():
            out.write(chunk)

    url = f"/media/listings/{subdir}/{filename}"
    tool = request.data.get("tool") or _infer_tool(uploaded.name)

    return Response(
        {
            "url": url,
            "caption": uploaded.name,
            "tool": tool,
            "kind": kind,
        },
        status=status.HTTP_201_CREATED,
    )
