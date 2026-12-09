"""Shared schema primitives for StudyOS."""

from __future__ import annotations

from pydantic import BaseModel, Field


class Localized(BaseModel):
    """Bilingual text pair in Vietnamese and English."""

    vi: str = Field(min_length=1)
    en: str = Field(min_length=1)


class SyncRecord(BaseModel):
    """Base fields for records synced across devices via GitHub."""

    id: str = Field(min_length=1, description="ULID or stable unique record identifier")
    createdAt: str = Field(min_length=1, description="ISO 8601 UTC timestamp")
    updatedAt: str = Field(min_length=1, description="ISO 8601 UTC timestamp")
    deleted: bool = False
