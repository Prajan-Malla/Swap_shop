import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../auth/authContext.ts";

/** Wraps routes that need an account; sends visitors to /login and back afterwards. */
export function RequireAuth() {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) {
    return <p className="loading-message">Checking your session...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  return <Outlet />;
}

/**
 * Wraps login/register so logged-in users skip straight to the marketplace,
 * or back to the page they were sent away from.
 */
export function PublicOnly() {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) {
    return <p className="loading-message">Checking your session...</p>;
  }

  if (user) {
    const from = (location.state as { from?: string } | null)?.from;
    const target = from && !from.startsWith("/login") && !from.startsWith("/register") ? from : "/";
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
