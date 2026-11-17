import { createContext, useContext } from "react";
import type { User } from "../types.ts";

export interface AuthState {
  user: User | null;
  /** True while the app checks for an existing session on first load. */
  checking: boolean;
  /** One-off message for the login screen, e.g. after logout or session expiry. */
  notice: string;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth must be used inside <AuthProvider>");
  return auth;
}
