import { ArrowLeft, LockKeyhole, Mail, UserRound } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { Logo } from "../components/Logo.jsx";
import { Footer } from "../components/Footer.jsx";
import { PasswordInput } from "../components/PasswordInput.jsx";
import TurnstileWidget from "../components/TurnstileWidget.jsx";
import { apiFetch } from "../utils/apiFetch.js";
import { auth } from "../config/firebase.js";
import { useTranslation } from "react-i18next";

// Accounts created before this timestamp are pre-cleared (auto-verification,
// no captcha) and are redirected directly after login. Accounts created on or
// after it must complete a Turnstile challenge before the site redirect.
const CLEARANCE_CUTOFF = new Date("2026-12-15T00:00:00Z");

function isPreCleared(user) {
  const created = user?.metadata?.creationTime;
  if (!created) return false; // unknown -> require challenge (fail-safe)
  return new Date(created) < CLEARANCE_CUTOFF;
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-8.2V3.06A11 11 0 0 0 12 1a11 11 0 0 1 9.82 6.94l-3.57 2.77a6.6 6.6 0 0 1-6.23 2.4z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.19 14.97 1 12 1 7.7 1 3.99 3.47 2.18 6.94l5.79 4.79C6.69 8.09 9.12 5.38 12 5.38z" />
    </svg>
  );
}

export function LoginPage() {
  const { isFirebaseConfigured, login, loginWithGoogle, register, resetPassword, user } = useAuth();
  const { t } = useTranslation();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [turnstileError, setTurnstileError] = useState("");
  const [turnstileBusy, setTurnstileBusy] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState(null);
  const turnstileWidgetRef = useRef(null);
  const [gatedNewUser, setGatedNewUser] = useState(false);
  const [gatedToken, setGatedToken] = useState(null);
  const [gatedError, setGatedError] = useState("");
  const [gatedBusy, setGatedBusy] = useState(false);
  const gatedWidgetRef = useRef(null);

  const verifyTurnstile = useCallback(async (token) => {
    setTurnstileError("");
    setTurnstileBusy(true);
    try {
      const response = await apiFetch("/api/turnstile-verify", {
        method: "POST",
        body: JSON.stringify({ token, action: "login" }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "Turnstile verification failed");
      }
      return true;
    } catch (err) {
      setTurnstileError(err.message || "Turnstile verification failed. Please try again.");
      return false;
    } finally {
      setTurnstileBusy(false);
    }
  }, []);

  const verifyGatedTurnstile = useCallback(async (token) => {
    setGatedError("");
    setGatedBusy(true);
    try {
      const response = await apiFetch("/api/turnstile-verify", {
        method: "POST",
        body: JSON.stringify({ token, action: "login" }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.ok) {
        throw new Error(payload.error || "Turnstile verification failed");
      }
      return true;
    } catch (err) {
      setGatedError(err.message || "Turnstile verification failed. Please try again.");
      return false;
    } finally {
      setGatedBusy(false);
    }
  }, []);

  const submitGatedChallenge = useCallback(async () => {
    if (!gatedToken) {
      setGatedError("Please complete the verification above before continuing.");
      return;
    }
    const ok = await verifyGatedTurnstile(gatedToken);
    if (ok) {
      setGatedNewUser(false);
      setGatedToken(null);
      setGatedError("");
    }
  }, [gatedToken, verifyGatedTurnstile]);

  if (user && !gatedNewUser) return <Navigate to="/app" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setResetSent(false);
    setTurnstileError("");
    try {
      const token = turnstileToken;

      if (mode === "register" || mode === "reset") {
        if (!token) {
          setTurnstileError("Please complete the verification above before submitting.");
          return;
        }
        const verified = await verifyTurnstile(token);
        if (!verified) {
          return;
        }
      }

      if (mode === "register") {
        await register(form.name, form.email, form.password);
      } else if (mode === "reset") {
        await resetPassword(form.email);
        setResetSent(true);
      } else {
        // Email/password login: no upfront captcha. Gate by account age so
        // pre-Dec-15-2026 accounts pass straight through, while newer accounts
        // must complete a Turnstile challenge before the site redirect.
        await login(form.email, form.password);
        const current = auth && auth.currentUser;
        if (current && !isPreCleared(current)) {
          setGatedNewUser(true);
        }
      }
    } catch (err) {
      const msg = err.message || "";
      setError(msg.replace(/^Firebase:\s*/i, ""));
    } finally {
      setBusy(false);
      if (turnstileWidgetRef.current) {
        turnstileWidgetRef.current.clear();
      }
      setTurnstileToken(null);
    }
  }

  async function handleGoogle() {
    setBusy(true);
    setError("");
    setResetSent(false);
    try {
      // Google sign-in requires no captcha and no age gate.
      await loginWithGoogle();
    } catch (err) {
      const msg = err.message || "";
      setError(msg.replace(/^Firebase:\s*/i, ""));
    } finally {
      setBusy(false);
    }
  }

  function switchMode(newMode) {
    setMode(newMode);
    setError("");
    setResetSent(false);
    setTurnstileToken(null);
    setTurnstileError("");
    setGatedNewUser(false);
    setGatedToken(null);
    setGatedError("");
  }

  return (
    <>
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-background via-surface to-secondary px-4 text-text-primary">
      <section className="w-full max-w-md rounded-3xl border border-border bg-surface p-8 shadow-2xl shadow-primary/20 backdrop-blur">
        <div className="mb-6 flex flex-col items-center">
          <Logo variant="horizontal" theme="light" className="mb-4 scale-90" />
          <h1 className="mt-2 text-3xl font-black tracking-tight text-text-primary">
            {mode === "register" ? t("auth.create_account") : mode === "reset" ? t("auth.reset_password") : t("auth.welcome_back")}
          </h1>
          <p className="mt-2 text-sm text-text-secondary text-center">
            {mode === "reset"
              ? t("auth.reset_subtitle")
              : isFirebaseConfigured
                ? t("auth.login_subtitle")
                : t("auth.config_missing")}
          </p>
        </div>

        <form className="grid gap-4" onSubmit={handleSubmit}>
          {mode === "register" ? (
            <label className="grid gap-2 text-sm font-bold text-text-primary">
              {t("profile.display_name")}
                <span className="flex items-center gap-2 rounded-xl border border-border px-3 transition-all focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/50">
                   <UserRound size={17} className="text-text-muted" />
                  <input
                    required
                    className="min-w-0 flex-1 py-3 outline-none bg-transparent text-text-primary"
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                  />
                </span>
            </label>
          ) : null}

          <label className="grid gap-2 text-sm font-bold text-text-primary">
            {t("auth.email")}
                <span className="flex items-center gap-2 rounded-xl border border-border px-3 transition-all focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/50">
                   <Mail size={17} className="text-text-muted" />
                  <input
                    required
                    type="email"
                    className="min-w-0 flex-1 py-3 outline-none bg-transparent text-text-primary"
                    value={form.email}
                    onChange={(event) => setForm({ ...form, email: event.target.value })}
                  />
                </span>
          </label>

          {mode !== "reset" ? (
            mode === "register" ? (
              <label className="grid gap-2 text-sm font-bold text-text-primary">
                {t("auth.password")}
                <PasswordInput
                  id="register-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  showValidation={true}
                />
              </label>
            ) : (
              <label className="grid gap-2 text-sm font-bold text-text-primary">
                {t("auth.password")}
                <div className="flex items-center gap-2 rounded-xl border border-border px-3 transition-all focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/50">
                  <LockKeyhole size={17} className="shrink-0 text-text-muted" />
                  <input
                    required
                    type="password"
                    className="min-w-0 flex-1 py-3 outline-none bg-transparent text-text-primary"
                    value={form.password}
                    onChange={(event) => setForm({ ...form, password: event.target.value })}
                  />
                </div>
              </label>
            )
          ) : null}

          {(mode === "register" || mode === "reset") && (
            <div>
              <label className="grid gap-2 text-sm font-bold text-text-primary">
                {t("auth.verify_human")}
              </label>
              <TurnstileWidget
                ref={turnstileWidgetRef}
                disabled={turnstileBusy}
                loading={turnstileBusy}
                errorMessage={turnstileError}
                onVerify={(token) => {
                  setTurnstileToken(token);
                  setTurnstileError("");
                }}
                onExpire={() => {
                  setTurnstileToken(null);
                  setTurnstileError("");
                }}
                onError={() => {
                  setTurnstileToken(null);
                  setTurnstileError("Turnstile widget encountered an error. Please refresh and try again.");
                }}
                className="w-full"
              />
            </div>
          )}

          {mode === "login" ? (
            <button
              type="button"
              onClick={handleGoogle}
              disabled={busy}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 font-black text-text-primary transition-all hover:bg-secondary active:scale-95 disabled:opacity-60"
            >
              <GoogleIcon /> {t("auth.continue_with_google")}
            </button>
          ) : null}

          {resetSent ? (
            <p className="rounded-xl bg-status-success/20 p-3 text-sm font-bold text-status-success">
              {t("auth.reset_sent")}
            </p>
          ) : null}

          {error ? <p className="rounded-xl bg-status-error/20 p-3 text-sm font-bold text-status-error">{error}</p> : null}

          <button
            disabled={busy || turnstileBusy || (mode === "reset" && resetSent)}
            className="rounded-xl bg-primary px-4 py-3 font-black text-white disabled:bg-surface transition-all hover:bg-primary-active active:scale-95"
          >
            {busy ? t("common.loading") : mode === "register" ? t("auth.create_account") : mode === "reset" ? t("auth.send_reset") : t("nav.login")}
          </button>
        </form>

        <div className="mt-5 flex flex-col items-center gap-3">
          {mode === "reset" ? (
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="flex items-center gap-1 text-sm font-bold text-primary"
            >
              <ArrowLeft size={16} /> {t("auth.back_to_login")}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => switchMode("register")}
                className="w-full text-sm font-bold text-primary"
              >
                {mode === "register" ? t("auth.has_account") : t("auth.no_account")}
              </button>
              <button
                type="button"
                onClick={() => switchMode("reset")}
                className="text-xs font-bold text-text-muted hover:text-primary transition-colors"
              >
                {t("auth.forgot_password")}
              </button>
            </>
          )}
        </div>
      </section>
    </main>
      {gatedNewUser ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gated-captcha-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 px-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <h2 id="gated-captcha-title" className="text-lg font-black text-text-primary">
              {t("auth.verify_human_title")}
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
              {t("auth.verify_human_desc")}
            </p>
            <div className="mt-4">
              <TurnstileWidget
                ref={gatedWidgetRef}
                disabled={gatedBusy}
                loading={gatedBusy}
                errorMessage={gatedError}
                onVerify={(token) => {
                  setGatedToken(token);
                  setGatedError("");
                }}
                onExpire={() => {
                  setGatedToken(null);
                }}
                onError={() => {
                  setGatedToken(null);
                  setGatedError("Turnstile widget encountered an error. Please refresh and try again.");
                }}
                className="w-full"
              />
            </div>
            {gatedError ? (
              <p className="mt-2 text-xs font-bold text-status-error">{gatedError}</p>
            ) : null}
            <button
              type="button"
              onClick={submitGatedChallenge}
              disabled={gatedBusy || !gatedToken}
              className="mt-4 w-full rounded-xl bg-primary px-4 py-3 font-black text-white disabled:bg-surface transition-all hover:bg-primary-active active:scale-95"
            >
              {gatedBusy ? t("common.loading") : t("auth.verify_continue")}
            </button>
          </div>
        </div>
      ) : null}
      <Footer />
    </>
  );
}
