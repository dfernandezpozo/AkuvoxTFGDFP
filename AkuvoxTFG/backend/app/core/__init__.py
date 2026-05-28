"""
@package core
@description Utilidades transversales del backend (autenticación JWT, etc.).
"""
from .auth import (
    LoginRequest, Token,
    authenticate, create_token, get_current_user,
    TOKEN_EXPIRE_HOURS,
)

__all__ = [
    "LoginRequest", "Token",
    "authenticate", "create_token", "get_current_user",
    "TOKEN_EXPIRE_HOURS",
]
