import { NavLink, Outlet } from "react-router";
import { useAuth } from "../auth/authContext.ts";

function navClass({ isActive }: { isActive: boolean }) {
  return isActive ? "tab active" : "tab";
}

/** Page frame: brand header, the white card, and (when logged in) the nav bar. */
export function Layout() {
  const { user, logout } = useAuth();

  // RequireAuth sends the user to /login once the user is cleared.
  function handleLogout() {
    logout().catch(() => undefined);
  }

  return (
    <main className="auth-page">
      <div className="page-glow page-glow-one" />
      <div className="page-glow page-glow-two" />

      <section className={user ? "auth-layout wide" : "auth-layout"}>
        <header className="brand-header">
          <div className="brand-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 8h18l-1.5 12h-15L3 8Z" />
              <path d="M8 9V6a4 4 0 0 1 8 0v3" />
            </svg>
          </div>
          <span>SWAP SHOP</span>
        </header>

        <section className="auth-card">
          {user && (
            <nav className="marketplace-nav" aria-label="Main">
              <NavLink to="/" end className={navClass}>Browse</NavLink>
              <NavLink to="/listings/new" className={navClass}>Sell an item</NavLink>
              <NavLink to="/my-listings" className={navClass}>My listings</NavLink>
              <span className="nav-spacer" />
              <span className="nav-user" title={user.email}>Hi, {user.name.split(" ")[0]}</span>
              <button type="button" className="text-button" onClick={handleLogout}>Log out</button>
            </nav>
          )}

          <Outlet />
        </section>

        <footer className="page-footer">Made for your campus community.</footer>
      </section>
    </main>
  );
}
