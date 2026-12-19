import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { sb } from "./supabase";
import { prefs } from "./storage";

export type Org = { id: string; name: string };
type State =
  | { status: "loading" }
  | { status: "signedOut" }
  | { status: "noOrg"; email: string }
  | { status: "ready"; email: string; userId: string; org: Org; orgs: Org[] };

type Ctx = {
  state: State;
  signIn: (email: string, password: string) => Promise<"ok" | "wrong" | "offline">;
  signOut: () => Promise<void>;
  pickOrg: (o: Org) => void;
};
const AuthCtx = createContext<Ctx | null>(null);

async function loadOrgs(): Promise<Org[]> {
  const { data, error } = await sb.from("organizations").select("id, name").order("name");
  if (error) throw error;
  return (data ?? []) as Org[];
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: "loading" });

  const fromSession = useCallback(async (s: Session | null) => {
    if (!s) return setState({ status: "signedOut" });
    try {
      const orgs = await loadOrgs();
      if (!orgs.length) return setState({ status: "noOrg", email: s.user.email ?? "" });
      const saved = await prefs.get("org");
      const org = orgs.find((o) => o.id === saved) ?? orgs[0]!;
      setState({ status: "ready", email: s.user.email ?? "", userId: s.user.id, org, orgs });
    } catch {
      // offline: angemeldet bleiben, später neu versuchen
      setState({ status: "noOrg", email: s.user.email ?? "" });
    }
  }, []);

  useEffect(() => {
    void sb.auth.getSession().then(({ data }) => fromSession(data.session));
    const { data } = sb.auth.onAuthStateChange((ev, s) => {
      if (ev === "SIGNED_OUT") setState({ status: "signedOut" });
      if (ev === "SIGNED_IN") void fromSession(s);
    });
    return () => data.subscription.unsubscribe();
  }, [fromSession]);

  const value = useMemo<Ctx>(
    () => ({
      state,
      signIn: async (email, password) => {
        try {
          const { error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
          if (!error) return "ok";
          return error.status && error.status >= 500 ? "offline" : error.message.toLowerCase().includes("fetch") ? "offline" : "wrong";
        } catch {
          return "offline";
        }
      },
      signOut: async () => {
        await sb.auth.signOut().catch(() => null);
        setState({ status: "signedOut" });
      },
      pickOrg: (o) => {
        void prefs.set("org", o.id);
        setState((s) => (s.status === "ready" ? { ...s, org: o } : s));
      },
    }),
    [state],
  );
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const v = useContext(AuthCtx);
  if (!v) throw new Error("AuthProvider fehlt");
  return v;
}

/** Nur in angemeldeten Bildschirmen benutzen */
export function useOrg() {
  const { state } = useAuth();
  if (state.status !== "ready") throw new Error("nicht angemeldet");
  return state.org;
}
