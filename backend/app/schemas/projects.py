from __future__ import annotations

import json
from typing import Any

from pydantic import BaseModel, Field, field_validator, model_validator


class ProjectWrite(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    requirements: str = Field(default="", max_length=4000)
    definition: dict[str, Any]

    @field_validator("title")
    @classmethod
    def normalize_title(cls, value: str) -> str:
        title = value.strip()
        if not title:
            raise ValueError("Project title cannot be blank.")
        return title

    @model_validator(mode="after")
    def validate_diagram_definition(self) -> ProjectWrite:
        nodes = self.definition.get("nodes", [])
        edges = self.definition.get("edges", [])
        if not isinstance(nodes, list) or len(nodes) > 500:
            raise ValueError("A project can contain at most 500 diagram nodes.")
        if not isinstance(edges, list) or len(edges) > 1500:
            raise ValueError("A project can contain at most 1,500 connections.")
        if len(json.dumps(self.definition, ensure_ascii=True)) > 5_000_000:
            raise ValueError("The saved diagram is too large (maximum 5 MB).")
        return self


class ProjectSummary(BaseModel):
    id: str
    title: str
    requirements: str
    created_at: str
    updated_at: str


class ProjectRead(ProjectSummary):
    definition: dict[str, Any]
