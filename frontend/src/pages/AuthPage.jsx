import { useState } from "react";
import { apiRequest } from "../utils/api.js";

const emptySignupForm = {
  fullName: "",
  username: "",
  password: "",
  confirmPassword: "",
  gender: "male",
};

function AuthPage({ onAuthSuccess }) {
  const [authMode, setAuthMode] = useState("login");
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [signupForm, setSignupForm] = useState(emptySignupForm);
  const [status, setStatus] = useState({ type: "idle", message: "" });
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogin(event) {
    event.preventDefault();
    setIsLoading(true);
    setStatus({ type: "idle", message: "" });

    const result = await apiRequest("/auth/login", {
      method: "POST",
      body: loginForm,
    });

    setIsLoading(false);
    if (result.ok) {
      setLoginForm({ username: "", password: "" });
      onAuthSuccess(result.data);
    } else {
      setStatus({ type: "error", message: result.error });
    }
  }

  async function handleSignup(event) {
    event.preventDefault();
    setIsLoading(true);
    setStatus({ type: "idle", message: "" });

    const result = await apiRequest("/auth/signup", {
      method: "POST",
      body: signupForm,
    });

    setIsLoading(false);
    if (result.ok) {
      setSignupForm(emptySignupForm);
      onAuthSuccess(result.data);
    } else {
      setStatus({ type: "error", message: result.error });
    }
  }

  return (
    <main className="auth-page">
      <section className="hero-card">
        <p className="eyebrow">Real-time MERN chat</p>
        <h1>Bring the conversation online.</h1>
        <p className="hero-copy">
          Sign in, find people, and start chatting through the API already
          waiting in your backend. Tiny ship, big door unlocked.
        </p>
      </section>

      <section className="auth-card">
        <div className="tabs" role="tablist" aria-label="Authentication mode">
          <button
            className={authMode === "login" ? "active" : ""}
            onClick={() => setAuthMode("login")}
            type="button"
          >
            Login
          </button>
          <button
            className={authMode === "signup" ? "active" : ""}
            onClick={() => setAuthMode("signup")}
            type="button"
          >
            Sign up
          </button>
        </div>

        {authMode === "login" ? (
          <form className="form-stack" onSubmit={handleLogin}>
            <label>
              Username
              <input
                autoComplete="username"
                onChange={(event) =>
                  setLoginForm({ ...loginForm, username: event.target.value })
                }
                placeholder="your_username"
                required
                value={loginForm.username}
              />
            </label>
            <label>
              Password
              <input
                autoComplete="current-password"
                onChange={(event) =>
                  setLoginForm({ ...loginForm, password: event.target.value })
                }
                placeholder="••••••••"
                required
                type="password"
                value={loginForm.password}
              />
            </label>
            <button className="primary-button" disabled={isLoading}>
              {isLoading ? "Signing in..." : "Sign in"}
            </button>
          </form>
        ) : (
          <form className="form-stack" onSubmit={handleSignup}>
            <label>
              Full name
              <input
                onChange={(event) =>
                  setSignupForm({ ...signupForm, fullName: event.target.value })
                }
                placeholder="Ada Lovelace"
                required
                value={signupForm.fullName}
              />
            </label>
            <label>
              Username
              <input
                autoComplete="username"
                onChange={(event) =>
                  setSignupForm({ ...signupForm, username: event.target.value })
                }
                placeholder="ada"
                required
                value={signupForm.username}
              />
            </label>
            <div className="split-fields">
              <label>
                Password
                <input
                  autoComplete="new-password"
                  minLength="6"
                  onChange={(event) =>
                    setSignupForm({ ...signupForm, password: event.target.value })
                  }
                  placeholder="6+ characters"
                  required
                  type="password"
                  value={signupForm.password}
                />
              </label>
              <label>
                Confirm
                <input
                  autoComplete="new-password"
                  minLength="6"
                  onChange={(event) =>
                    setSignupForm({
                      ...signupForm,
                      confirmPassword: event.target.value,
                    })
                  }
                  placeholder="repeat password"
                  required
                  type="password"
                  value={signupForm.confirmPassword}
                />
              </label>
            </div>
            <label>
              Avatar style
              <select
                onChange={(event) =>
                  setSignupForm({ ...signupForm, gender: event.target.value })
                }
                value={signupForm.gender}
              >
                <option value="male">Boy avatar</option>
                <option value="female">Girl avatar</option>
              </select>
            </label>
            <button className="primary-button" disabled={isLoading}>
              {isLoading ? "Creating account..." : "Create account"}
            </button>
          </form>
        )}

        {status.message && (
          <p className={`status-message ${status.type}`}>{status.message}</p>
        )}
      </section>
    </main>
  );
}

export default AuthPage;
