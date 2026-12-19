"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { apiFetch } from "../api-client";

export type AuthUser = {
  id: string;
  email: string;
  created_at: string;
};

function isAuthUser(value: unknown): value is AuthUser {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.id === "string"
    && typeof record.email === "string"
    && typeof record.created_at === "string";
}

export default function AuthPanel({
  initialError,
  initialMessage,
  onAuthenticated,
  onContinueAsGuest,
}: {
  initialError: string;
  initialMessage?: string;
  onAuthenticated: (user: AuthUser) => void;
  onContinueAsGuest?: () => void;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await apiFetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new Error(`The server returned an invalid response (HTTP ${response.status}).`);
      }
      if (!response.ok) {
        const detail = typeof payload === "object" && payload !== null && "detail" in payload
          ? payload.detail
          : null;
        throw new Error(typeof detail === "string" ? detail : `Sign-in failed with status ${response.status}.`);
      }
      if (!isAuthUser(payload)) {
        throw new Error("The server returned an invalid account response.");
      }
      onAuthenticated(payload);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-brand-panel">
        <Link className="brand auth-brand" href="/" aria-label="AI Arch Designer home">
          <span className="brand-mark" aria-hidden="true">✦</span>
          <span>AI Arch Designer</span>
        </Link>
        <div className="auth-brand-copy">
          <p className="eyebrow">YOUR IDEAS, ARCHITECTED</p>
          <h1>Design better systems, together.</h1>
          <p>Sign in to save your architecture projects and continue designing from anywhere.</p>
          <div className="auth-illustration" aria-hidden="true">
            <span className="auth-orbit auth-orbit-one" />
            <span className="auth-orbit auth-orbit-two" />
            <span className="auth-node auth-node-one">API</span>
            <span className="auth-node auth-node-two">DB</span>
            <span className="auth-node auth-node-three">AI</span>
            <span className="auth-link auth-link-one" />
            <span className="auth-link auth-link-two" />
          </div>
        </div>
        <p className="auth-footnote">Private workspace · Your projects belong to your account</p>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-card">
          <p className="eyebrow">{mode === "login" ? "WELCOME BACK" : "GET STARTED"}</p>
          <h2>{mode === "login" ? "Sign in to your account" : "Create your account"}</h2>
          <p className="auth-form-copy">
            {mode === "login"
              ? "Enter your account details to continue."
              : "Create an account to save and manage your designs."}
          </p>
          {initialMessage && <p className="auth-info" role="status">{initialMessage}</p>}
          <form className="auth-form" onSubmit={(event) => void submit(event)}>
            <label>
              Email address
              <input
                autoComplete="email"
                autoFocus
                maxLength={254}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                type="email"
                value={email}
              />
            </label>
            <label>
              Password
              <input
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                maxLength={128}
                minLength={12}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={mode === "login" ? "Enter your password" : "At least 12 characters"}
                required
                type="password"
                value={password}
              />
              {mode === "register" && <small>Use at least 12 characters.</small>}
            </label>
            {initialError && <p className="auth-error" role="alert">{initialError}</p>}
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="auth-submit" disabled={busy} type="submit">
              {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
            </button>
          </form>
          <p className="auth-mode-switch">
            {mode === "login" ? "New to AI Arch Designer?" : "Already have an account?"}
            {" "}
            <button
              disabled={busy}
              onClick={() => {
                setMode((current) => current === "login" ? "register" : "login");
                setError("");
              }}
              type="button"
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </p>
          {onContinueAsGuest && (
            <button className="auth-guest-button" onClick={onContinueAsGuest} type="button">
              Continue without signing in
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
