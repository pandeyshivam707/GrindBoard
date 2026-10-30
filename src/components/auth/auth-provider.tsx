"use client";
import {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { accountUserSchema, type AccountUser } from "@/features/auth/model";
import { workspaceStore } from "@/features/workspace/store";
import type { PublicAuthConfig } from "@/features/auth/config";

interface AuthContextValue {
  user: AccountUser | null;
  config: PublicAuthConfig | null;
  configurationError: string | null;
  sessionError: string | null;
  announceChange: () => void;
}
const AuthContext = createContext<AuthContextValue | null>(null);
export function AuthProvider({
  initialUser,
  config,
  configurationError,
  sessionError,
  children,
}: {
  initialUser: AccountUser | null;
  config: PublicAuthConfig | null;
  configurationError: string | null;
  sessionError: string | null;
  children: ReactNode;
}) {
  const [state, setState] = useState({ user: initialUser, sessionError });
  const identity = useRef(initialUser?.id ?? "guest");
  const broadcast = useRef<BroadcastChannel | null>(null);
  const requestVersion = useRef(0);
  const refresh = useCallback(async () => {
    const version = ++requestVersion.current;
    try {
      const response = await fetch("/auth/session", {
        cache: "no-store",
        credentials: "same-origin",
        signal: AbortSignal.timeout(12000),
      });
      const result: unknown = await response.json();
      if (version !== requestVersion.current) return;
      const raw =
        result && typeof result === "object" && "user" in result
          ? result.user
          : null;
      const parsed = accountUserSchema.safeParse(raw);
      const user = response.ok && parsed.success ? parsed.data : null;
      const nextIdentity = user?.id ?? "guest";
      if (nextIdentity !== identity.current) {
        workspaceStore.setOwner(null);
        identity.current = nextIdentity;
      }
      setState({
        user,
        sessionError: response.ok
          ? null
          : "Your session could not be verified. Sign in again or retry.",
      });
      if (!user && /^\/account(?:\/|$)/.test(window.location.pathname)) {
        const login = new URL("/login", window.location.origin);
        login.searchParams.set("next", "/account");
        window.location.replace(login.href);
      }
    } catch {
      if (version !== requestVersion.current) return;
      workspaceStore.setOwner(null);
      identity.current = "guest";
      setState({
        user: null,
        sessionError:
          "Your session could not be verified. Your personal workspace is hidden until you sign in again.",
      });
    }
  }, []);
  useEffect(() => {
    workspaceStore.configure(config);
    workspaceStore.setOwner(state.user?.id ?? "guest");
  }, [state, config]);
  useEffect(() => {
    if (!config) return;
    const client = createBrowserSupabase(config);
    const { data } = client.auth.onAuthStateChange((event) => {
      if (event === "INITIAL_SESSION") return;
      if (event === "SIGNED_OUT") {
        requestVersion.current += 1;
        workspaceStore.setOwner(null);
        identity.current = "guest";
        setState({ user: null, sessionError: null });
      } else
        window.setTimeout(() => {
          void refresh();
        }, 0);
    });
    if (typeof BroadcastChannel !== "undefined") {
      broadcast.current = new BroadcastChannel("grindboard:auth-changed");
      broadcast.current.onmessage = (event) => {
        // A new same-account tab asks for verification without destroying an
        // open editor. Actual login/logout broadcasts invalidate immediately.
        if (event.data !== "check") workspaceStore.setOwner(null);
        void refresh();
      };
      broadcast.current.postMessage("check");
    }
    const focus = () => {
      if (document.visibilityState === "visible") {
        void refresh().then(() => workspaceStore.revalidate());
      }
    };
    window.addEventListener("focus", focus);
    const timer = window.setInterval(focus, 60000);
    const invalidateRequests = () => {
      requestVersion.current += 1;
    };
    return () => {
      data.subscription.unsubscribe();
      broadcast.current?.close();
      window.removeEventListener("focus", focus);
      window.clearInterval(timer);
      invalidateRequests();
    };
  }, [config, refresh]);
  const announceChange = () => broadcast.current?.postMessage("verify");
  return (
    <AuthContext.Provider
      value={{ ...state, config, configurationError, announceChange }}
    >
      <Fragment key={state.user?.id ?? "guest"}>{children}</Fragment>
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("AuthProvider is required");
  return context;
}
