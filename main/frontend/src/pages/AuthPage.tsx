import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { errorMessage, registerUser } from "../api.ts";
import { useAuth } from "../auth/authContext.ts";
import { ErrorNotice, SuccessNotice } from "../components/Notice.tsx";

interface LocationState {
  from?: string;
  message?: string;
  email?: string;
}

/** Login and registration share one screen with tabs, like the original design. */
export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { login, notice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as LocationState;

  const [form, setForm] = useState({ name: "", email: state.email ?? "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isRegister = mode === "register";

  function update(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isRegister) {
        await registerUser(form);
        navigate("/login", {
          replace: true,
          state: { message: "Account created! You can now log in.", email: form.email, from: state.from },
        });
      } else {
        // PublicOnly redirects to state.from (or "/") once the user is set.
        await login(form.email, form.password);
      }
    } catch (err) {
      setError(errorMessage(err, "Something went wrong. Please try again."));
      setLoading(false);
    }
  }

  return (
    <>
      <div className="card-heading">
        <h1>Your campus marketplace starts here.</h1>
        <p>{isRegister ? "Create an account to join your campus community." : "Log in to your student marketplace."}</p>
      </div>

      <div className="tabs">
        <Link to="/login" state={state} className={!isRegister ? "tab active" : "tab"}>Log in</Link>
        <Link to="/register" state={state} className={isRegister ? "tab active" : "tab"}>Register</Link>
      </div>

      <form onSubmit={handleSubmit}>
        {isRegister && (
          <label className="form-field">
            <span>Full name</span>
            <input name="name" value={form.name} onChange={update} placeholder="Your full name" autoComplete="name" maxLength={100} required />
          </label>
        )}

        <label className="form-field">
          <span>Email</span>
          <input name="email" type="email" value={form.email} onChange={update} placeholder="you@example.com" autoComplete="email" required />
        </label>

        <label className="form-field">
          <span>Password</span>
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={update}
            placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
            autoComplete={isRegister ? "new-password" : "current-password"}
            minLength={isRegister ? 8 : undefined}
            maxLength={72}
            required
          />
        </label>

        <ErrorNotice message={error} />
        {!error && <SuccessNotice message={state.message ?? notice} />}

        <button className="primary-button" type="submit" disabled={loading}>
          {loading ? "Please wait..." : isRegister ? "Create account" : "Log in"}
          {!loading && <span aria-hidden="true"> →</span>}
        </button>
      </form>

      <p className="switch-prompt">
        {isRegister ? "Already have an account?" : "New to Swap Shop?"}{" "}
        <Link to={isRegister ? "/login" : "/register"} state={state} className="text-button">
          {isRegister ? "Log in" : "Register"}
        </Link>
      </p>
    </>
  );
}
