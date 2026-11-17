import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { getCurrentUser, loginUser, logoutUser, SESSION_EXPIRED_EVENT } from "../api.ts";
import type { User } from "../types.ts";
import { AuthContext, type AuthState } from "./authContext.ts";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [notice, setNotice] = useState("");

  // Restore the session after a page refresh.
  useEffect(() => {
    let cancelled = false;
    getCurrentUser()
      .then((current) => !cancelled && setUser(current))
      .catch(() => !cancelled && setUser(null))
      .finally(() => !cancelled && setChecking(false));
    return () => {
      cancelled = true;
    };
  }, []);

  // Any 401 from the API means the session is gone.
  useEffect(() => {
    // Only protected endpoints fire this, so the user was logged in.
    const onExpired = () => {
      setNotice("Your session has expired. Please log in again.");
      setUser(null);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const loggedIn = await loginUser({ email, password });
    setNotice("");
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      setNotice("You have been logged out.");
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthState>(
    () => ({ user, checking, notice, login, logout }),
    [user, checking, notice, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
