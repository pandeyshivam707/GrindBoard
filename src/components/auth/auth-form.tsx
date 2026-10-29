"use client";
import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { useAuth } from "./auth-provider";
import {
  authInputSchema,
  safeDestination,
  type AuthOperation,
} from "@/features/auth/model";

export type AuthFormKind = "login" | "signup" | "forgot" | "reset";
const copy = {
  login: {
    title: "Welcome back.",
    intro: "A little progress starts with showing up.",
    submit: "Sign in",
    busy: "Signing in…",
  },
  signup: {
    title: "A place to begin.",
    intro: "Create your Grindboard account. Your preparation starts here.",
    submit: "Create account",
    busy: "Creating account…",
  },
  forgot: {
    title: "Find your way back.",
    intro: "We'll help you reset your password with a secure email link.",
    submit: "Send reset link",
    busy: "Sending link…",
  },
  reset: {
    title: "A fresh start.",
    intro: "Choose a new password for your verified recovery session.",
    submit: "Update password",
    busy: "Updating password…",
  },
};

function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
  minimum,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  minimum?: number;
}) {
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="auth-password">
        <input
          id={id}
          type={shown ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          autoComplete={autoComplete}
          minLength={minimum}
          maxLength={128}
        />
        <button
          type="button"
          aria-label={`${shown ? "Hide" : "Show"} ${label.toLowerCase()}`}
          aria-pressed={shown}
          onClick={() => setShown(!shown)}
        >
          {shown ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

export function AuthForm({
  kind,
  next,
  notice,
  linkError = false,
  hasRecoverySession = false,
}: {
  kind: AuthFormKind;
  next?: string;
  notice?: string;
  linkError?: boolean;
  hasRecoverySession?: boolean;
}) {
  const { config, configurationError, sessionError, announceChange } =
    useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const unavailable = !config || (kind === "reset" && !hasRecoverySession);
  const send = async (operation: AuthOperation) => {
    setError("");
    setMessage("");
    const raw = {
      operation,
      email: email.trim(),
      displayName: name,
      password,
      confirmPassword,
      next: safeDestination(next),
    };
    const parsed = authInputSchema(config?.passwordMinLength ?? 6).safeParse(
      raw,
    );
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/auth/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
        signal: AbortSignal.timeout(18000),
      });
      const result: {
        error?: string;
        message?: string;
        redirect?: string;
        oauth?: boolean;
      } = await response.json();
      if (!response.ok || result.error) {
        setError(
          result.error ?? "We couldn't complete that request. Please retry.",
        );
        return;
      }
      if (result.redirect) {
        announceChange();
        if (result.oauth && config) {
          const url = new URL(result.redirect);
          if (
            url.origin !== config.url ||
            url.pathname !== "/auth/v1/authorize"
          )
            throw new Error("Invalid OAuth destination");
          window.location.assign(url.href);
        } else
          window.location.assign(
            result.redirect === "/login?notice=password-updated"
              ? result.redirect
              : safeDestination(result.redirect),
          );
        return;
      }
      setPassword("");
      setConfirmPassword("");
      setMessage(result.message ?? "Check your email for the next step.");
    } catch {
      setError(
        "We couldn't reach authentication or the request timed out. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(kind);
  };
  return (
    <div className="auth-form-card">
      <div className="auth-form-kicker">
        <span /> Your next chapter
      </div>
      <h1>{copy[kind].title}</h1>
      <p className="auth-intro">{copy[kind].intro}</p>
      {configurationError && (
        <p className="auth-feedback auth-feedback-error" role="alert">
          {configurationError}
        </p>
      )}
      {kind === "reset" && !hasRecoverySession && config && (
        <p className="auth-feedback auth-feedback-error" role="alert">
          Open a valid password recovery link to continue. If yours expired or
          was already used,{" "}
          <Link href="/forgot-password">request a new link</Link>.
        </p>
      )}
      {linkError && (
        <p className="auth-feedback auth-feedback-error" role="alert">
          This authentication link was cancelled, invalid, expired, or already
          used. Start again below, or{" "}
          <Link href="/forgot-password">request a fresh recovery link</Link>.
        </p>
      )}
      {notice === "password-updated" && (
        <p className="auth-feedback" role="status">
          Your password was updated. Sign in with your new password.
        </p>
      )}
      {sessionError && (
        <p className="auth-feedback auth-feedback-error" role="alert">
          {sessionError}
        </p>
      )}
      {config?.googleEnabled && (kind === "login" || kind === "signup") && (
        <>
          <button
            type="button"
            className="auth-google"
            disabled={busy}
            onClick={() => void send("google")}
          >
            <span aria-hidden="true">G</span> Continue with Google
          </button>
          <div className="auth-divider">
            <span>or with email</span>
          </div>
        </>
      )}
      <form onSubmit={submit} className="auth-form" noValidate>
        {kind === "signup" && (
          <div className="auth-field">
            <label htmlFor="auth-name">Display name</label>
            <input
              id="auth-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              maxLength={80}
              required
            />
          </div>
        )}
        {kind !== "reset" && (
          <div className="auth-field">
            <label htmlFor="auth-email">Email address</label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              inputMode="email"
              maxLength={254}
              required
              placeholder="you@example.com"
            />
          </div>
        )}
        {kind !== "forgot" && (
          <PasswordField
            label={kind === "reset" ? "New password" : "Password"}
            value={password}
            onChange={setPassword}
            autoComplete={
              kind === "login" ? "current-password" : "new-password"
            }
            minimum={
              kind === "login" ? undefined : (config?.passwordMinLength ?? 6)
            }
          />
        )}
        {(kind === "signup" || kind === "reset") && (
          <>
            <p className="auth-hint">
              At least {config?.passwordMinLength ?? 6} characters. A longer,
              unique password is recommended.
            </p>
            <PasswordField
              label="Confirm password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
            />
          </>
        )}
        {kind === "login" && (
          <Link href="/forgot-password" className="auth-forgot">
            Forgot password?
          </Link>
        )}
        <div aria-live="polite" aria-atomic="true">
          {error && (
            <p className="auth-feedback auth-feedback-error" role="alert">
              {error}
            </p>
          )}
          {message && (
            <p className="auth-feedback" role="status">
              {message}
            </p>
          )}
        </div>
        <button
          className="button button-dark auth-submit"
          disabled={busy || unavailable}
          type="submit"
        >
          {busy ? copy[kind].busy : copy[kind].submit}
          <ArrowRight size={18} />
        </button>
      </form>
      <p className="auth-switch">
        {kind === "login" ? (
          <>
            New here?{" "}
            <Link
              href={`/signup?next=${encodeURIComponent(safeDestination(next))}`}
            >
              Create an account
            </Link>
          </>
        ) : kind === "signup" ? (
          <>
            Already have an account?{" "}
            <Link
              href={`/login?next=${encodeURIComponent(safeDestination(next))}`}
            >
              Sign in
            </Link>
          </>
        ) : (
          <Link href="/login">Back to sign in</Link>
        )}
      </p>
      <div className="auth-local-note">
        <LockKeyhole size={16} />
        <p>
          Accounts are ready for your identity. Progress and notes still stay in
          this browser. No cloud sync yet.
        </p>
      </div>
      <Link href="/dashboard" className="auth-demo-link">
        <Mail size={15} aria-hidden="true" /> Just exploring? Open the public
        Demo Workspace <ArrowRight size={14} />
      </Link>
    </div>
  );
}
