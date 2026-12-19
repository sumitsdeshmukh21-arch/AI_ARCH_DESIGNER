"use client";

import { useEffect, useState, type FormEvent } from "react";

export type AIProvider = "openai-compatible" | "ollama";

export type AIModelSettingsValue = {
  provider: AIProvider;
  baseUrl: string;
  model: string;
  apiKey: string;
};

export type ArchitectureAnalysis = {
  summary: string;
  recommendations: string[];
  bottlenecks: string[];
};

const defaults: Record<AIProvider, string> = {
  "openai-compatible": "https://api.openai.com/v1",
  ollama: "http://localhost:11434",
};

const modelOptions: Record<AIProvider, { id: string; label: string }[]> = {
  "openai-compatible": [
    { id: "gpt-4o-mini", label: "GPT-4o mini" },
    { id: "gpt-4o", label: "GPT-4o" },
    { id: "gpt-4.1-mini", label: "GPT-4.1 mini" },
    { id: "gpt-4.1", label: "GPT-4.1" },
  ],
  ollama: [
    { id: "llama3.2", label: "Llama 3.2" },
    { id: "qwen2.5", label: "Qwen 2.5" },
    { id: "mistral", label: "Mistral" },
    { id: "deepseek-r1", label: "DeepSeek R1" },
    { id: "gemma3", label: "Gemma 3" },
  ],
};

export default function AIModelSettings({
  open,
  value,
  onSave,
  onClose,
}: {
  open: boolean;
  value: AIModelSettingsValue | null;
  onSave: (settings: AIModelSettingsValue) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<AIModelSettingsValue>({
    provider: "ollama",
    baseUrl: defaults.ollama,
    model: "",
    apiKey: "",
  });
  const [customModelSelected, setCustomModelSelected] = useState(false);
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (open) {
      const settings = value ?? {
        provider: "ollama",
        baseUrl: defaults.ollama,
        model: "",
        apiKey: "",
      };
      setDraft(settings);
      setCustomModelSelected(
        Boolean(settings.model && !modelOptions[settings.provider].some(({ id }) => id === settings.model)),
      );
      setValidationError("");
    }
  }, [open, value]);

  if (!open) return null;

  const isKnownModel = modelOptions[draft.provider].some(({ id }) => id === draft.model);
  const selectedModel = customModelSelected
    ? "__custom__"
    : isKnownModel
      ? draft.model
      : "";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.model.trim()) {
      setValidationError("Enter the model name you have installed or access to.");
      return;
    }
    if (draft.provider === "openai-compatible" && !draft.apiKey.trim()) {
      setValidationError("Enter your provider API key. It is not saved to the server.");
      return;
    }
    try {
      const parsed = new URL(draft.baseUrl);
      if (!["http:", "https:"].includes(parsed.protocol)) {
        setValidationError("The endpoint must use HTTP or HTTPS.");
        return;
      }
    } catch {
      setValidationError("Enter a valid model endpoint URL.");
      return;
    }
    onSave({ ...draft, baseUrl: draft.baseUrl.replace(/\/+$/, ""), model: draft.model.trim() });
  }

  return (
    <div
      className="settings-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        aria-labelledby="ai-settings-title"
        aria-modal="true"
        className="ai-settings-dialog"
        role="dialog"
      >
        <div className="ai-settings-heading">
          <div className="ai-settings-mark" aria-hidden="true">✦</div>
          <div>
            <p className="eyebrow">YOUR MODEL, YOUR CONTROL</p>
            <h2 id="ai-settings-title">Connect an AI model</h2>
            <p>Choose your model and connect with your own provider credentials.</p>
          </div>
          <button className="settings-close" aria-label="Close AI model settings" onClick={onClose}>×</button>
        </div>

        <form className="ai-settings-form" onSubmit={submit}>
          <label>
            Provider
            <select
              value={draft.provider}
              onChange={(event) => {
                const provider: AIProvider = event.target.value === "ollama" ? "ollama" : "openai-compatible";
                setDraft((current) => ({
                  ...current,
                  provider,
                  baseUrl: current.baseUrl === defaults[current.provider] ? defaults[provider] : current.baseUrl,
                  model: "",
                  apiKey: provider === "openai-compatible" ? current.apiKey : "",
                }));
                setCustomModelSelected(false);
                setValidationError("");
              }}
            >
              <option value="ollama">Ollama (local model)</option>
              <option value="openai-compatible">OpenAI-compatible API</option>
            </select>
          </label>

          <label>
            Model
            <select
              aria-label="Select model"
              value={selectedModel}
              onChange={(event) => {
                const model = event.target.value;
                if (model === "__custom__") {
                  setCustomModelSelected(true);
                  if (isKnownModel) {
                    setDraft((current) => ({ ...current, model: "" }));
                  }
                } else {
                  setCustomModelSelected(false);
                  setDraft((current) => ({ ...current, model }));
                }
              }}
            >
              <option value="">Select a model</option>
              {modelOptions[draft.provider].map(({ id, label }) => (
                <option key={id} value={id}>{label} ({id})</option>
              ))}
              <option value="__custom__">Other — enter model ID</option>
            </select>
            {customModelSelected && (
              <input
                autoComplete="off"
                aria-label="Custom model ID"
                maxLength={120}
                placeholder={draft.provider === "ollama" ? "e.g. llama3.2:latest" : "Model ID from your API provider"}
                value={draft.model}
                onChange={(event) => setDraft((current) => ({ ...current, model: event.target.value }))}
              />
            )}
            <small>
              {draft.provider === "ollama"
                ? "Choose a model installed in your Ollama library, or enter its exact tag."
                : "Choose a model supported by your API provider, or enter its exact model ID."}
            </small>
          </label>

          <label>
            Endpoint URL
            <input
              autoComplete="url"
              maxLength={500}
              placeholder={defaults[draft.provider]}
              type="url"
              value={draft.baseUrl}
              onChange={(event) => setDraft((current) => ({ ...current, baseUrl: event.target.value }))}
            />
            <small>
              {draft.provider === "ollama"
                ? "Usually http://localhost:11434. Ollama must be running on this computer."
                : "Use your provider's OpenAI-compatible API base URL."}
            </small>
          </label>

          {draft.provider === "openai-compatible" && (
            <label>
              API key
              <input
                autoComplete="new-password"
                maxLength={1024}
                placeholder="Paste your own provider API key"
                type="password"
                value={draft.apiKey}
                onChange={(event) => setDraft((current) => ({ ...current, apiKey: event.target.value }))}
              />
              <small>The key is held in this tab’s memory and sent only with your analysis request.</small>
            </label>
          )}

          {draft.provider === "ollama" && (
            <p className="ollama-key-note">Ollama runs your selected local model; no API key is required.</p>
          )}

          <div className="privacy-note">
            <strong>Private by design</strong>
            <span>Only this architecture is sent to your selected endpoint; prompts are treated as untrusted data and never run as tools. Your API key stays in this tab and is sent only with analysis. Each request is capped at 400 output tokens; limits are 5 per minute and 30 per day. Avoid putting secrets in diagram descriptions.</span>
          </div>

          {validationError && <p className="settings-validation-error" role="alert">{validationError}</p>}

          <div className="ai-settings-actions">
            <button className="settings-cancel" type="button" onClick={onClose}>Cancel</button>
            <button className="settings-save" type="submit">Use this model</button>
          </div>
        </form>
      </section>
    </div>
  );
}
