"""Validation of Rails-issued JWTs.

The Rails identity service signs tokens with HS256 using JWT_SHARED_SECRET.
Django doesn't store users itself; the token's payload tells us who is acting
(`username`, `role`, `email`, `user_id`). We expose that as a lightweight
``RailsUser`` object that DRF treats as ``request.user``.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

import jwt
from django.conf import settings
from rest_framework import authentication, exceptions


@dataclass
class RailsUser:
    id: str
    username: str
    email: str
    role: str

    @property
    def is_authenticated(self) -> bool:
        return True

    def __str__(self) -> str:
        return self.username


class RailsJWTAuthentication(authentication.BaseAuthentication):
    keyword = "Bearer"

    def authenticate(self, request) -> Optional[tuple[RailsUser, str]]:
        header = request.META.get("HTTP_AUTHORIZATION", "")
        if not header.startswith(self.keyword + " "):
            return None
        token = header[len(self.keyword) + 1 :].strip()
        if not token:
            return None
        try:
            payload = jwt.decode(
                token,
                settings.JWT_SHARED_SECRET,
                algorithms=["HS256"],
                options={"require": ["exp", "user_id", "username", "role"]},
            )
        except jwt.ExpiredSignatureError as exc:
            raise exceptions.AuthenticationFailed("Token expired.") from exc
        except jwt.InvalidTokenError as exc:
            raise exceptions.AuthenticationFailed("Invalid token.") from exc

        user = RailsUser(
            id=str(payload["user_id"]),
            username=str(payload["username"]),
            email=str(payload.get("email", "")),
            role=str(payload["role"]),
        )
        return user, token
