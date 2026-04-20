import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";

const FRIENDLY_ERRORS = {
  "auth/user-not-found":    "Invalid email or password.",
  "auth/wrong-password":    "Invalid email or password.",
  "auth/invalid-credential":"Invalid email or password.",
  "auth/too-many-requests": "Too many attempts. Try again later.",
};

const Spinner = ({ light }) => (
  <span style={{ width: 16, height: 16, border: `2px solid ${light ? "rgba(255,255,255,0.3)" : "rgba(139,92,246,0.3)"}`, borderTopColor: light ? "#fff" : "var(--accent-purple)", borderRadius: "50%", display: "inline-block", animation: "spin 0.8s linear infinite" }} />
);

export default function Login() {
  const [email, setEmail]           = useState("");
  const [password, setPassword]     = useState("");
  const [error, setError]           = useState("");
  const [loading, setLoading]       = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { document.title = "Admin Login | Birthdex"; }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!email.trim()) return setError("Email is required.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    setLoading(true);
    try { await login(email.trim(), password); navigate("/admin"); }
    catch (err) { setError(FRIENDLY_ERRORS[err.code ?? ""] ?? err.message); }
    finally { setLoading(false); }
  }

  async function handleGoogleSignIn() {
    setError("");
    setGoogleLoading(true);
    try { await loginWithGoogle(); navigate("/admin"); }
    catch (err) {
      if (err.code !== "auth/popup-closed-by-user" && err.code !== "auth/cancelled-popup-request")
        setError("Google sign-in failed. Please try again.");
    }
    finally { setGoogleLoading(false); }
  }

  return (
    <>
      <div id="blob-1" className="bg-blob" />
      <div id="blob-2" className="bg-blob" />

      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, position: "relative", zIndex: 1 }}>
        <div style={{ width: "100%", maxWidth: 430 }}>

          {/* Card */}
          <div style={{ background: "var(--card-bg)", border: "var(--card-border)", backdropFilter: "blur(24px)", borderRadius: 24, padding: "40px 36px", boxShadow: "0 20px 60px rgba(0,0,0,0.5), inset 0 0 20px rgba(255,255,255,0.02)" }}>

            {/* Logo */}
            <div style={{ textAlign: "center", marginBottom: 32 }}>
              <div className="logo-icon" style={{ margin: "0 auto 16px", width: 56, height: 56, borderRadius: 16, fontSize: "1.8rem" }}>🎂</div>
              <h1 style={{ fontSize: "1.7rem", fontWeight: 800, letterSpacing: -0.5 }}>Birthdex Pro</h1>
              <p style={{ color: "var(--text-gray)", fontSize: "0.88rem", marginTop: 5 }}>Admin Access Only</p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }} noValidate>
              <div>
                <label className="dark-label">Email Address</label>
                <input className="dark-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@sst.edu" autoComplete="email" />
              </div>
              <div>
                <label className="dark-label">Password</label>
                <input className="dark-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" />
              </div>

              {error && (
                <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 12, padding: "12px 16px", color: "#fca5a5", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 8 }}>
                  ⚠️ {error}
                </div>
              )}

              <button className="accent-btn" type="submit" disabled={loading || googleLoading}
                style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, padding: 14 }}>
                {loading ? <><Spinner light /><span>Signing in…</span></> : "Sign In"}
              </button>
            </form>

            {/* Divider */}
            <div style={{ display: "flex", alignItems: "center", gap: 14, margin: "22px 0" }}>
              <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.08)" }} />
              <span style={{ color: "var(--text-gray)", fontSize: "0.78rem", fontWeight: 600 }}>OR</span>
              <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.08)" }} />
            </div>

            {/* Google Button */}
            <button type="button" onClick={handleGoogleSignIn} disabled={loading || googleLoading}
              className="ghost-btn"
              style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 12, padding: 14 }}>
              {googleLoading ? (
                <><Spinner /><span>Signing in…</span></>
              ) : (
                <>
                  <svg style={{ width: 18, height: 18, flexShrink: 0 }} viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  Continue with Google
                </>
              )}
            </button>

            {/* Back link */}
            <div style={{ textAlign: "center", marginTop: 24 }}>
              <Link to="/" style={{ color: "var(--text-gray)", fontSize: "0.85rem", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4, transition: "0.2s" }}
                onMouseEnter={(e) => e.target.style.color = "var(--accent-purple)"}
                onMouseLeave={(e) => e.target.style.color = "var(--text-gray)"}
              >
                ← Back to Home
              </Link>
            </div>
          </div>

          <p style={{ textAlign: "center", color: "rgba(255,255,255,0.2)", fontSize: "0.75rem", marginTop: 20 }}>
            Birthdex | SST — End-Term Project
          </p>
        </div>
      </div>
    </>
  );
}
