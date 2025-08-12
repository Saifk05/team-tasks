import { useState } from "react";
import "../styles/login.css";

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import type { UserCredential } from "firebase/auth";
import { useNavigate } from "react-router-dom";

import { auth, db } from "../lib/firebase";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

export default function Login() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const navigate = useNavigate();

  const toggle = () => {
    setErr(null);
    setMode((m) => (m === "signin" ? "signup" : "signin"));
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const emailTrim = email.trim();
      let cred: UserCredential;

      if (mode === "signin") {
        cred = await signInWithEmailAndPassword(auth, emailTrim, pass);
      } else {
        cred = await createUserWithEmailAndPassword(auth, emailTrim, pass);

        const nameTrim = name.trim();
        if (nameTrim) await updateProfile(cred.user, { displayName: nameTrim });

        await setDoc(doc(db, "users", cred.user.uid), {
          displayName: nameTrim || "",
          email: cred.user.email,
          role: "member",
          createdAt: serverTimestamp(),
        });
      }

      navigate("/", { replace: true });
    } catch (e: any) {
      setErr(e?.message || "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-container">
      <main className="login-card" role="main" aria-label="Authentication">
        <header className="login-header">
          <h2 className="login-title">
            {mode === "signin" ? "Welcome Back 👋" : "Create your account 🧑‍🚀"}
          </h2>
          <p className="login-sub">
            {mode === "signin" ? "Please log in to continue" : "It takes less than a minute"}
          </p>
        </header>

        <form className="login-form" onSubmit={onSubmit}>
          {mode === "signup" && (
            <div className="input-group">
              <label className="input-label" htmlFor="fullName">Full name</label>
              <input
                id="fullName"
                className="login-input"
                placeholder="Full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoComplete="name"
              />
            </div>
          )}

          <div className="input-group">
            <label className="input-label" htmlFor="email">Email</label>
            <input
              id="email"
              className="login-input"
              placeholder="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="password">Password</label>
            <input
              id="password"
              className="login-input"
              placeholder="Password"
              type="password"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              required
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
            />
          </div>

          {err && <div className="auth-error" role="alert">{err}</div>}

          <button className="login-button" type="submit" disabled={busy}>
            {busy
              ? mode === "signin" ? "Signing in…" : "Creating…"
              : mode === "signin" ? "Sign In" : "Create account"}
          </button>
        </form>

        <footer className="login-footer">
          {mode === "signin" ? (
            <>
              New here?{" "}
              <button type="button" className="link-btn" onClick={toggle}>
                Create an account
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button type="button" className="link-btn" onClick={toggle}>
                Sign in
              </button>
            </>
          )}
        </footer>
      </main>
    </div>
  );
}
