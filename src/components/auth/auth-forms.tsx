"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Leaf,
  LoaderCircle,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";
import { authClient, googleAuthEnabled, safeReturnPath } from "@/lib/auth-client";
import { clearAuthToken } from "@/lib/auth-token";

type FormMode = "login" | "register";

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "We could not complete that request. Please try again.";
}

function AuthShell({
  mode,
  children,
}: {
  mode: FormMode;
  children: React.ReactNode;
}) {
  const isLogin = mode === "login";

  return (
    <main className="auth-page">
      <div aria-hidden="true" className="auth-decoration auth-decoration-one" />
      <div aria-hidden="true" className="auth-decoration auth-decoration-two" />
      <div className="auth-layout">
        <aside className="auth-story">
          <Link aria-label="SellKoro home" className="auth-brand" href="/">
            <span className="auth-brand-icon"><Leaf aria-hidden="true" size={21} /></span>
            <span>Sell<span>Koro</span></span>
          </Link>
          <div className="auth-story-copy">
            <p className="auth-eyebrow">Good finds, good people</p>
            <h1>{isLogin ? "Welcome back to your community." : "Make good things part of your story."}</h1>
            <p>
              {isLogin
                ? "Sign in to pick up where you left off and keep discovering good things nearby."
                : "Create your SellKoro account to explore community listings and share something good."}
            </p>
          </div>
          <span className="auth-story-footnote"><span /> A little more local. A little less waste.</span>
        </aside>
        <section
          aria-labelledby="auth-form-title"
          className="auth-card"
        >
          <div className="auth-card-heading">
            <span className="auth-card-mark"><LockKeyhole aria-hidden="true" size={19} /></span>
            <div>
              <p className="eyebrow">{isLogin ? "Your SellKoro" : "Join the community"}</p>
              <h2 id="auth-form-title">{isLogin ? "Log in" : "Create your account"}</h2>
            </div>
          </div>
          {children}
          <p className="auth-switch">
            {isLogin ? "New to SellKoro?" : "Already have an account?"}{" "}
            <Link href={isLogin ? "/register" : "/login"}>
              {isLogin ? "Create an account" : "Log in"}
            </Link>
          </p>
          <Link className="auth-home-link" href="/">Back to SellKoro <ArrowRight aria-hidden="true" size={14} /></Link>
        </section>
      </div>
    </main>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggle,
  autoComplete,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggle: () => void;
  autoComplete: string;
  error?: string;
}) {
  const errorId = `${id}-error`;
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className={`auth-input-wrap${error ? " has-error" : ""}`}>
        <LockKeyhole aria-hidden="true" size={17} />
        <input
          aria-describedby={error ? errorId : undefined}
          aria-invalid={Boolean(error)}
          autoComplete={autoComplete}
          id={id}
          minLength={8}
          onChange={(event) => onChange(event.target.value)}
          required
          type={visible ? "text" : "password"}
          value={value}
        />
        <button
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="password-toggle"
          onClick={onToggle}
          type="button"
        >
          {visible ? <EyeOff aria-hidden="true" size={17} /> : <Eye aria-hidden="true" size={17} />}
        </button>
      </div>
      {error ? <span className="auth-field-error" id={errorId} role="alert">{error}</span> : null}
    </div>
  );
}

function EmailField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="auth-field">
      <label htmlFor="auth-email">Email address</label>
      <div className="auth-input-wrap">
        <Mail aria-hidden="true" size={17} />
        <input
          autoComplete="email"
          id="auth-email"
          name="email"
          onChange={(event) => onChange(event.target.value)}
          placeholder="you@example.com"
          required
          type="email"
          value={value}
        />
      </div>
    </div>
  );
}

function GoogleButton({
  busy,
  onClick,
}: {
  busy: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className="auth-google-button"
      disabled={busy}
      onClick={onClick}
      type="button"
    >
      <span aria-hidden="true" className="google-mark">G</span>
      Continue with Google
    </button>
  );
}

export function LoginForm() {
  return (
    <Suspense fallback={<main aria-live="polite" className="auth-page"><div className="auth-loading-card">Loading secure sign in…</div></main>}>
      <LoginFormContent />
    </Suspense>
  );
}

function isAdministratorRole(role: unknown): boolean {
  return typeof role === "string" && role.split(",").some((item) => item.trim() === "admin");
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const adminLogin = searchParams.get("audience") === "admin";
  const completeAdminOAuth = adminLogin && searchParams.get("complete") === "1";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!completeAdminOAuth) return;
    let active = true;
    void authClient.getSession()
      .then(async (result) => {
        const role = (result.data?.user as unknown as { role?: string } | undefined)?.role;
        if (!active) return;
        if (isAdministratorRole(role)) {
          router.replace(getReturnPath());
          router.refresh();
          return;
        }
        await authClient.signOut();
        clearAuthToken();
        if (active) {
          setError("This account does not have administrator access. No role was changed.");
          router.replace("/login?audience=admin");
        }
      })
      .catch(async () => {
        await authClient.signOut();
        clearAuthToken();
        if (active) {
          setError("Administrator access could not be verified. Please sign in again.");
          router.replace("/login?audience=admin");
        }
      });
    return () => {
      active = false;
    };
  }, [completeAdminOAuth, router]);

  function getReturnPath(): string {
    if (typeof window === "undefined") return "/dashboard";
    const returnTo = new URLSearchParams(window.location.search).get("returnTo");
    return returnTo ? safeReturnPath(returnTo) : "/dashboard";
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
        callbackURL: getReturnPath(),
      });
      if (result.error) {
        setError(result.error.message || "Email or password was not accepted.");
        return;
      }
      clearAuthToken();
      if (adminLogin) {
        const session = await authClient.getSession();
        const role = (session.data?.user as unknown as { role?: string } | undefined)?.role;
        if (!isAdministratorRole(role)) {
          await authClient.signOut();
          clearAuthToken();
          setError("This account does not have administrator access. No role was changed.");
          return;
        }
      }
      router.replace(getReturnPath());
      router.refresh();
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
    setError("");
    clearAuthToken();
    setBusy(true);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: adminLogin
          ? `/login?audience=admin&complete=1&returnTo=${encodeURIComponent(getReturnPath())}`
          : getReturnPath(),
      });
      if (result.error) setError(result.error.message || "Google sign-in is unavailable.");
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell mode="login">
      <div aria-label="Choose sign-in type" className="login-audience-options">
        <button
          aria-pressed={!adminLogin}
          className={!adminLogin ? "is-selected" : ""}
          onClick={() => {
            setError("");
            router.replace("/login");
          }}
          type="button"
        >
          Customer / Seller Login
        </button>
        <button
          aria-pressed={adminLogin}
          className={adminLogin ? "is-selected" : ""}
          onClick={() => {
            setError("");
            router.replace("/login?audience=admin");
          }}
          type="button"
        >
          Administrator Login
        </button>
      </div>
      <p className="login-audience-note">
        {adminLogin
          ? "Sign in with your existing account. SellKoro verifies administrator access from the backend; this option cannot grant an admin role."
          : "Use your existing customer or approved seller account."}
      </p>
      <form className="auth-form" onSubmit={submit}>
        {error ? <p className="auth-alert" role="alert">{error}</p> : null}
        {completeAdminOAuth ? <p className="auth-success" role="status">Verifying administrator access…</p> : null}
        <EmailField onChange={setEmail} value={email} />
        <PasswordField
          autoComplete="current-password"
          id="auth-password"
          label="Password"
          onChange={setPassword}
          onToggle={() => setPasswordVisible((value) => !value)}
          value={password}
          visible={passwordVisible}
        />
        <button className="auth-submit" disabled={busy} type="submit">
          {busy ? <LoaderCircle aria-hidden="true" className="auth-spinner" size={18} /> : null}
          {busy ? "Signing in..." : adminLogin ? "Log in as administrator" : "Log in"}
          {!busy ? <ArrowRight aria-hidden="true" size={17} /> : null}
        </button>
      </form>
      {googleAuthEnabled ? (
        <div className="auth-alternative">
          <span>or</span>
          <GoogleButton busy={busy} onClick={signInWithGoogle} />
        </div>
      ) : (
        <p className="auth-provider-note">Google sign-in is not enabled for this environment.</p>
      )}
    </AuthShell>
  );
}

export function RegistrationForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (password.length < 8) {
      setError("Your password must be at least 8 characters.");
      return;
    }
    if (password !== confirmation) {
      setError("");
      return;
    }

    setBusy(true);
    try {
      const result = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        callbackURL: "/account?welcome=1",
      });
      if (result.error) {
        setError(result.error.message || "We could not create your account.");
        return;
      }
      clearAuthToken();
      setSuccess("Your customer account is ready. Taking you to your account…");
      router.replace("/account?welcome=1");
      router.refresh();
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function registerWithGoogle() {
    setError("");
    clearAuthToken();
    setBusy(true);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/account?welcome=1",
        newUserCallbackURL: "/account?welcome=1",
      });
      if (result.error) setError(result.error.message || "Google registration is unavailable.");
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell mode="register">
      <form className="auth-form" onSubmit={submit}>
        {error ? <p className="auth-alert" role="alert">{error}</p> : null}
        {success ? <p className="auth-success" role="status">{success}</p> : null}
        <div className="auth-field">
          <label htmlFor="auth-name">Full name</label>
          <div className="auth-input-wrap">
            <UserRound aria-hidden="true" size={17} />
            <input
              autoComplete="name"
              id="auth-name"
              maxLength={120}
              minLength={2}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name"
              required
              value={name}
            />
          </div>
        </div>
        <EmailField onChange={setEmail} value={email} />
        <PasswordField
          autoComplete="new-password"
          id="auth-password"
          label="Password"
          onChange={setPassword}
          onToggle={() => setPasswordVisible((value) => !value)}
          value={password}
          visible={passwordVisible}
        />
        <PasswordField
          autoComplete="new-password"
          error={confirmation && confirmation !== password ? "The passwords do not match." : undefined}
          id="auth-confirm-password"
          label="Confirm password"
          onChange={setConfirmation}
          onToggle={() => setPasswordVisible((value) => !value)}
          value={confirmation}
          visible={passwordVisible}
        />
        <p className="auth-role-note">
          New accounts start with customer access. Seller access requires a separate application and admin approval; registration cannot select or grant a role.
        </p>
        <button className="auth-submit" disabled={busy} type="submit">
          {busy ? <LoaderCircle aria-hidden="true" className="auth-spinner" size={18} /> : null}
          {busy ? "Creating account..." : "Create account"}
          {!busy ? <ArrowRight aria-hidden="true" size={17} /> : null}
        </button>
      </form>
      {googleAuthEnabled ? (
        <div className="auth-alternative">
          <span>or</span>
          <GoogleButton busy={busy} onClick={registerWithGoogle} />
        </div>
      ) : (
        <p className="auth-provider-note">Google sign-in is not enabled for this environment.</p>
      )}
    </AuthShell>
  );
}
