"use client";
import Link from "next/link";
import { useState } from "react";
import { LogOut, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "./auth-provider";
import { workspaceStore } from "@/features/workspace/store";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

export function SignOutButton({
  className = "button button-outline",
  menuItem = false,
}: {
  className?: string;
  menuItem?: boolean;
}) {
  const { announceChange } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const button = (
    <button
      type="button"
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        setError("");
        try {
          const response = await fetch("/auth/action", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ operation: "logout" }),
            signal: AbortSignal.timeout(18000),
          });
          if (!response.ok) throw new Error();
          workspaceStore.setOwner(null);
          announceChange();
          window.location.assign(new URL("/", window.location.origin).href);
        } catch {
          setError(
            "Sign-out could not be confirmed. Check your connection and retry.",
          );
          setBusy(false);
        }
      }}
    >
      <LogOut size={16} />
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
  return (
    <>
      {menuItem ? (
        <DropdownMenu.Item asChild onSelect={(event) => event.preventDefault()}>
          {button}
        </DropdownMenu.Item>
      ) : (
        button
      )}
      {error && (
        <p className="auth-inline-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

export function AccountSection() {
  const { user, configurationError, sessionError } = useAuth();
  return (
    <section
      className="panel account-section"
      aria-labelledby="account-heading"
    >
      <div className="panel-head">
        <div>
          <h2 id="account-heading">Your account</h2>
          <p>Identity and sign-in, separate from workspace preferences.</p>
        </div>
        {user ? <ShieldCheck size={20} /> : <UserRound size={20} />}
      </div>
      <div className="account-section-body">
        {user ? (
          <>
            <dl className="account-facts">
              <div>
                <dt>Status</dt>
                <dd>Signed in</dd>
              </div>
              <div>
                <dt>Display name</dt>
                <dd>{user.displayName || "Not supplied"}</dd>
              </div>
              <div>
                <dt>
                  {user.emailVerified
                    ? "Verified email"
                    : "Email · confirmation pending"}
                </dt>
                <dd>{user.email || "Not supplied"}</dd>
              </div>
              <div>
                <dt>Login method</dt>
                <dd>
                  {user.providers.length
                    ? user.providers
                        .map((provider) =>
                          provider === "email"
                            ? "Email and password"
                            : provider === "google"
                              ? "Google"
                              : provider,
                        )
                        .join(", ")
                    : "Supabase account"}
                </dd>
              </div>
            </dl>
            <p className="account-local-explanation">
              Your progress and Markdown notes are isolated to this account in
              this browser. Cloud synchronization is not active yet. This is not
              encrypted device storage.
            </p>
            <p className="account-local-explanation">
              Earlier browser-local progress, if any, remains preserved
              separately. It is not automatically assigned to this account.
            </p>
            <div className="account-section-actions">
              {user.providers.includes("email") && (
                <Link className="button button-outline" href="/forgot-password">
                  Reset password by email
                </Link>
              )}
              <SignOutButton />
            </div>
          </>
        ) : (
          <>
            <p>
              You’re exploring the public Demo Workspace. Sign in to use your
              own separate browser-local preparation space.
            </p>
            {configurationError && (
              <p role="status" className="auth-inline-error">
                {configurationError}
              </p>
            )}
            {sessionError && (
              <p role="status" className="auth-inline-error">
                {sessionError}
              </p>
            )}
            <div className="account-section-actions">
              <Link className="button button-dark" href="/login?next=/settings">
                Sign in
              </Link>
              <Link
                className="button button-outline"
                href="/signup?next=/settings"
              >
                Create account
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
