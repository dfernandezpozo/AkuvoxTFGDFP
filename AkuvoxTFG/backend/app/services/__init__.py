"""
@package services
@description Clientes de servicios externos usados por el backend.
"""
from .akuvox_client import AkuvoxClient, AkuvoxError

__all__ = ["AkuvoxClient", "AkuvoxError"]
