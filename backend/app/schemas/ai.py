from __future__ import annotations

import ipaddress
from typing import Annotated, Literal
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field, model_validator


LOCAL_MODEL_HOSTS = {"localhost", "127.0.0.1", "::1", "host.docker.internal"}
MAX_CONTEXT_CHARACTERS = 6_000


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class ArchitectureComponentInput(StrictModel):
    name: str = Field(min_length=1, max_length=80)
    description: str = Field(default="", max_length=120)


class ArchitectureConnectionInput(StrictModel):
    source: str = Field(min_length=1, max_length=80)
    target: str = Field(min_length=1, max_length=80)
    label: str = Field(default="", max_length=60)


class ArchitectureAnalysisRequest(StrictModel):
    provider: Literal["ollama", "openai-compatible"]
    base_url: str = Field(min_length=1, max_length=500)
    model: str = Field(min_length=1, max_length=120)
    requirements: str = Field(default="", max_length=1_200)
    components: list[ArchitectureComponentInput] = Field(max_length=30)
    connections: list[ArchitectureConnectionInput] = Field(max_length=60)

    @model_validator(mode="after")
    def validate_provider_endpoint(self) -> ArchitectureAnalysisRequest:
        context_characters = len(self.requirements)
        context_characters += sum(
            len(component.name) + len(component.description)
            for component in self.components
        )
        context_characters += sum(
            len(connection.source) + len(connection.target) + len(connection.label)
            for connection in self.connections
        )
        if context_characters > MAX_CONTEXT_CHARACTERS:
            raise ValueError(
                f"Architecture context cannot exceed {MAX_CONTEXT_CHARACTERS} characters."
            )

        parsed = urlsplit(self.base_url)
        hostname = (parsed.hostname or "").lower()
        if parsed.scheme not in {"http", "https"} or not hostname:
            raise ValueError("The provider endpoint must be an HTTP or HTTPS URL.")
        if parsed.username or parsed.password or parsed.query or parsed.fragment:
            raise ValueError("Provider endpoints cannot include credentials, query strings, or fragments.")

        is_local = hostname in LOCAL_MODEL_HOSTS
        if self.provider == "ollama" and not is_local:
            raise ValueError("Ollama must use a local endpoint such as http://localhost:11434.")
        if self.provider == "openai-compatible" and not is_local and parsed.scheme != "https":
            raise ValueError("OpenAI-compatible remote endpoints must use HTTPS.")
        if not is_local:
            if hostname.endswith((".localhost", ".local", ".internal", ".test")):
                raise ValueError("Private and local hostnames are not allowed for remote model endpoints.")
            try:
                address = ipaddress.ip_address(hostname)
            except ValueError:
                address = None
            if address is not None and not address.is_global:
                raise ValueError("Remote model endpoints cannot use private or reserved IP addresses.")
        return self


AnalysisText = Annotated[str, Field(min_length=1, max_length=180)]


class ArchitectureAnalysis(StrictModel):
    summary: str = Field(min_length=1, max_length=500)
    recommendations: list[AnalysisText] = Field(default_factory=list, max_length=3)
    bottlenecks: list[AnalysisText] = Field(default_factory=list, max_length=3)
