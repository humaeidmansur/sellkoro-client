"use client";

import { Suspense, useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  IdCard,
  Leaf,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { authClient, googleAuthEnabled, safeReturnPath } from "@/lib/auth-client";
import { authenticatedFetch, clearAuthToken } from "@/lib/auth-token";

type FormMode = "login" | "register";
type LoginOption = "marketplace" | "admin";

type SessionUser = {
  role?: unknown;
  sellerStatus?: unknown;
};

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "We could not complete that request. Please try again.";
}

function getRoles(role: unknown): string[] {
  return typeof role === "string"
    ? role.split(",").map((item) => item.trim()).filter(Boolean)
    : [];
}

function isAdministratorRole(role: unknown): boolean {
  return getRoles(role).includes("admin");
}

function getMarketplaceDestination(
  user: SessionUser | undefined,
  returnTo: string,
  explicitReturnTo: boolean,
): string {
  if (explicitReturnTo) return returnTo;
  const roles = getRoles(user?.role);
  const sellerStatus =
    typeof user?.sellerStatus === "string" ? user.sellerStatus : "not_applied";
  if (roles.includes("admin")) return "/dashboard";
  if (roles.includes("seller") || sellerStatus === "approved") {
    return "/dashboard/listings";
  }
  if (
    sellerStatus === "pending" ||
    sellerStatus === "rejected" ||
    roles.includes("pending_seller")
  ) {
    return "/dashboard/application";
  }
  return "/account";
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" className="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.31v3.09A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.29 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.31a12 12 0 0 0 0 10.76l3.98-3.09Z" />
      <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44A11.96 11.96 0 0 0 12 0 12 12 0 0 0 1.31 6.62l3.98 3.09C6.23 6.87 8.88 4.76 12 4.76Z" />
    </svg>
  );
}

function AuthShell({
  mode,
  registerHref = "/register",
  children,
}: {
  mode: FormMode;
  registerHref?: string;
  children: ReactNode;
}) {
  const isLogin = mode === "login";

  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden bg-base-200 p-4 sm:p-8 lg:p-14">
      <div aria-hidden="true" className="pointer-events-none absolute -top-48 -left-36 h-[300px] w-[300px] rounded-full border border-emerald/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-52 -bottom-44 h-[440px] w-[440px] rounded-full border border-gold/15" />
      <div className="relative z-10 grid w-full max-w-[1030px] overflow-hidden rounded-[2rem] border border-border-soft bg-base-100 shadow-[var(--sk-shadow)] lg:min-h-[620px] lg:grid-cols-[0.92fr_1.08fr]">
        <aside className="flex flex-col justify-between gap-10 bg-[linear-gradient(145deg,#073b31,#062f28)] p-8 text-cream sm:p-10 lg:p-14">
          <Link aria-label="SellKoro home" className="inline-flex w-fit items-center gap-2.5 text-[1.35rem] font-black tracking-[-0.07em]" href="/">
            <span className="grid h-[39px] w-[39px] place-items-center rounded-[13px] bg-gold text-forest-deep">
              <Leaf aria-hidden="true" size={21} />
            </span>
            <span>Sell<span className="text-[var(--sk-gold-light)]">Koro</span></span>
          </Link>
          <div className="max-w-[400px] lg:my-14">
            <p className="m-0 text-[0.67rem] font-extrabold tracking-[0.14em] text-[var(--sk-gold-light)] uppercase">
              Good finds, good people
            </p>
            {isLogin ? (
              <>
                <p className="mt-3.5 mb-0 text-[clamp(2.15rem,4vw,3.45rem)] leading-[1.06] font-black tracking-[-0.07em] text-[#fff9e9] text-balance">
                  A second life for good things.
                </p>
                <p className="mt-4 max-w-[350px] text-[0.84rem] leading-[1.75] text-cream/75">
                  Buy thoughtfully, sell what you no longer need, and keep useful things in the community.
                </p>
              </>
            ) : (
              <>
                <p className="mt-3.5 mb-0 text-[clamp(2.15rem,4vw,3.45rem)] leading-[1.06] font-black tracking-[-0.07em] text-[#fff9e9] text-balance">
                  Make good things part of your story.
                </p>
                <p className="mt-4 max-w-[350px] text-[0.84rem] leading-[1.75] text-cream/75">
                  Create your SellKoro account to explore community listings and share something good.
                </p>
              </>
            )}
          </div>
          <span className="inline-flex items-center gap-2 text-[0.66rem] font-bold text-cream/70">
            <span className="h-px w-[22px] bg-gold" /> A little more local. A little less waste.
          </span>
        </aside>
        <section
          aria-labelledby="auth-form-title"
          className="flex min-w-0 flex-col justify-center p-6 sm:p-10 lg:p-14"
        >
          <div className="mb-6 flex items-center gap-3.5">
            <span className="grid h-[45px] w-[45px] shrink-0 place-items-center rounded-[15px] border border-gold/40 bg-base-200 text-emerald">
              <LockKeyhole aria-hidden="true" size={19} />
            </span>
            <div>
              <p className="m-0 text-[0.61rem] font-extrabold tracking-[0.12em] text-muted uppercase">
                {isLogin ? "Your SellKoro" : "Join the community"}
              </p>
              <h1 id="auth-form-title" className="mt-0.5 mb-0 text-[clamp(1.65rem,2.6vw,2.1rem)] font-black tracking-[-0.06em] text-base-content">
                {isLogin ? "Welcome Back" : "Create your account"}
              </h1>
            </div>
          </div>
          {isLogin ? (
            <p className="m-0 mb-6 text-[0.84rem] leading-[1.6] text-muted">
              Find good things. Give them a second life.
            </p>
          ) : null}
          {children}
          <p className="mt-5 mb-0 text-center text-[0.7rem] text-muted">
            {isLogin ? "New to SellKoro?" : "Already have an account?"}{" "}
            <Link className="font-extrabold text-emerald hover:underline" href={isLogin ? registerHref : "/login"}>
              {isLogin ? "Create an account" : "Log in"}
            </Link>
          </p>
          <Link className="mt-4 inline-flex items-center justify-center gap-1 text-[0.64rem] font-extrabold text-emerald hover:underline" href="/">
            Back to SellKoro <ArrowRight aria-hidden="true" size={14} />
          </Link>
        </section>
      </div>
    </main>
  );
}

function FieldWrapper({
  id,
  label,
  children,
  error,
}: {
  id: string;
  label: string;
  children: ReactNode;
  error?: string;
}) {
  return (
    <div className="grid min-w-0 gap-1.5">
      <label className="text-[0.72rem] font-extrabold text-base-content" htmlFor={id}>{label}</label>
      {children}
      {error ? <span className="text-[0.68rem] font-bold text-error" id={`${id}-error`} role="alert">{error}</span> : null}
    </div>
  );
}

function InputFrame({
  children,
  error,
}: {
  children: ReactNode;
  error?: string;
}) {
  return (
    <div className={`flex min-h-[48px] items-center gap-2.5 rounded-[0.85rem] border bg-base-200 px-3.5 text-muted transition focus-within:border-emerald focus-within:ring-[3px] focus-within:ring-emerald/15 ${error ? "border-error" : "border-border-soft"}`}>
      {children}
    </div>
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
  minLength,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggle: () => void;
  autoComplete: string;
  error?: string;
  minLength?: number;
}) {
  const errorId = `${id}-error`;
  return (
    <FieldWrapper error={error} id={id} label={label}>
      <InputFrame error={error}>
        <LockKeyhole aria-hidden="true" className="shrink-0" size={17} />
        <input
          aria-describedby={error ? errorId : undefined}
          aria-invalid={Boolean(error)}
          autoComplete={autoComplete}
          className="min-h-[45px] min-w-0 w-full bg-transparent text-[0.8rem] text-base-content outline-0 placeholder:text-muted/70"
          id={id}
          minLength={minLength}
          onChange={(event) => onChange(event.target.value)}
          required
          type={visible ? "text" : "password"}
          value={value}
        />
        <button
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[0.6rem] text-muted transition hover:bg-base-100 hover:text-emerald focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald"
          onClick={onToggle}
          type="button"
        >
          {visible ? <EyeOff aria-hidden="true" size={17} /> : <Eye aria-hidden="true" size={17} />}
        </button>
      </InputFrame>
    </FieldWrapper>
  );
}

function EmailField({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  return (
    <FieldWrapper error={error} id="auth-email" label="Email address">
      <InputFrame error={error}>
        <Mail aria-hidden="true" className="shrink-0" size={17} />
        <input
          aria-describedby={error ? "auth-email-error" : undefined}
          aria-invalid={Boolean(error)}
          autoComplete="email"
          className="min-h-[45px] min-w-0 w-full bg-transparent text-[0.8rem] text-base-content outline-0 placeholder:text-muted/70"
          id="auth-email"
          name="email"
          onChange={(event) => onChange(event.target.value)}
          placeholder="you@example.com"
          required
          type="email"
          value={value}
        />
      </InputFrame>
    </FieldWrapper>
  );
}

function GoogleButton({
  busy,
  onClick,
  label = "Continue with Google",
}: {
  busy: boolean;
  onClick: () => void;
  label?: string;
}) {
  return (
    <button
      aria-busy={busy}
      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-[0.85rem] border border-border-soft bg-base-100 px-4 text-[0.75rem] font-extrabold text-base-content transition hover:border-emerald/40 hover:bg-base-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald disabled:cursor-wait disabled:opacity-65"
      disabled={busy}
      onClick={onClick}
      type="button"
    >
      {busy ? <LoaderCircle aria-hidden="true" className="animate-spin text-emerald" size={17} /> : <GoogleIcon />}
      {busy ? "Opening Google..." : label}
    </button>
  );
}

function AlternativeAuth({ children }: { children: ReactNode }) {
  return (
    <div className="mt-5 grid justify-items-center gap-3.5">
      <div className="flex w-full items-center gap-2.5 text-[0.65rem] text-muted">
        <span className="h-px flex-1 bg-border-soft" />
        <span>or</span>
        <span className="h-px flex-1 bg-border-soft" />
      </div>
      {children}
    </div>
  );
}

export function LoginForm() {
  return (
    <Suspense fallback={<main aria-live="polite" className="grid min-h-svh place-items-center bg-base-200 p-6"><div className="w-full max-w-[500px] rounded-[1.25rem] border border-border-soft bg-base-100 p-8 text-center text-sm text-muted">Loading secure sign in…</div></main>}>
      <LoginFormContent />
    </Suspense>
  );
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawReturnTo = searchParams.get("returnTo");
  const returnTo = safeReturnPath(rawReturnTo);
  const explicitReturnTo = Boolean(
    rawReturnTo && rawReturnTo.startsWith("/") && !rawReturnTo.startsWith("//"),
  );
  const initialOption: LoginOption =
    searchParams.get("audience") === "admin" || searchParams.get("mode") === "admin"
      ? "admin"
      : "marketplace";
  const completeAdminOAuth =
    initialOption === "admin" && searchParams.get("complete") === "1";

  const [option, setOption] = useState<LoginOption>(initialOption);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [officialId, setOfficialId] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const adminLogin = option === "admin";
  const registerHref = explicitReturnTo
    ? `/register?returnTo=${encodeURIComponent(returnTo)}`
    : "/register";

  function loginUrl(next: LoginOption): string {
    const params = new URLSearchParams();
    if (next === "admin") params.set("audience", "admin");
    if (rawReturnTo) params.set("returnTo", returnTo);
    const query = params.toString();
    return query ? `/login?${query}` : "/login";
  }

  function selectOption(next: LoginOption) {
    if (busy || googleBusy || completeAdminOAuth || next === option) return;
    setOption(next);
    setError("");
    setOfficialId("");
    window.history.replaceState(null, "", loginUrl(next));
  }

  function switchToAdminLogin() {
    setOption("admin");
    setOfficialId("");
    setNotice("This account is an administrator. The form switched to Administrative Login; please enter your Official ID.");
    window.history.replaceState(null, "", loginUrl("admin"));
  }

  useEffect(() => {
    if (!completeAdminOAuth) return;
    let active = true;
    void authClient.getSession()
      .then(async (result) => {
        const user = result.data?.user as unknown as SessionUser | undefined;
        if (!active) return;
        if (isAdministratorRole(user?.role)) {
          router.replace(explicitReturnTo ? returnTo : "/dashboard");
          router.refresh();
          return;
        }
        await authClient.signOut();
        clearAuthToken();
        if (active) {
          setError("This account does not have administrator access. No role was changed.");
          window.history.replaceState(null, "", loginUrl("admin"));
        }
      })
      .catch(async () => {
        await authClient.signOut();
        clearAuthToken();
        if (active) {
          setError("Administrator access could not be verified. Please sign in again.");
          window.history.replaceState(null, "", loginUrl("admin"));
        }
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completeAdminOAuth, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || googleBusy || completeAdminOAuth) return;
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Please enter your email address and password.");
      return;
    }
    if (adminLogin && officialId.trim().length < 4) {
      setError("Please enter your Official ID.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const result = await authClient.signIn.email({
        email: trimmedEmail,
        password,
        ...(adminLogin ? {} : { callbackURL: returnTo }),
      });
      if (result.error) {
        setError(result.error.message || "Email or password was not accepted.");
        return;
      }
      clearAuthToken();
      const session = await authClient.getSession();
      const sessionUser = session.data?.user as unknown as SessionUser | undefined;
      if (!sessionUser) {
        await authClient.signOut();
        clearAuthToken();
        setError("Your session could not be verified. Please try again.");
        return;
      }
      if (!adminLogin && isAdministratorRole(sessionUser.role)) {
        // Using the admin email on the Buyer / Seller form automatically
        // switches to the Administrative Login option, which requires the
        // Official ID verification below.
        switchToAdminLogin();
        return;
      }
      if (adminLogin) {
        if (!isAdministratorRole(sessionUser.role)) {
          await authClient.signOut();
          clearAuthToken();
          setError("This account does not have administrator access. No role was changed.");
          return;
        }
        const verification = await authenticatedFetch("/api/auth/verify-official-id", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ officialId: officialId.trim() }),
        });
        const payload = await verification.json().catch(() => undefined) as { message?: string } | undefined;
        if (!verification.ok) {
          await authClient.signOut();
          clearAuthToken();
          setError(payload?.message || "Official ID could not be verified. Administrator access was not granted.");
          return;
        }
      }
      const destination = adminLogin
        ? explicitReturnTo ? returnTo : "/dashboard"
        : getMarketplaceDestination(sessionUser, returnTo, explicitReturnTo);
      router.replace(destination);
      router.refresh();
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
    if (googleBusy || busy || completeAdminOAuth) return;
    setError("");
    clearAuthToken();
    setGoogleBusy(true);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: returnTo,
      });
      if (result.error) setError(result.error.message || "Google sign-in is unavailable.");
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setGoogleBusy(false);
    }
  }

  return (
    <AuthShell mode="login" registerHref={registerHref}>
      <div aria-label="Choose login option" className="mb-5 grid gap-3 sm:grid-cols-2" role="group">
        <button
          aria-pressed={!adminLogin}
          className={`flex items-center gap-3 rounded-[1rem] border p-3.5 text-left transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald disabled:cursor-wait disabled:opacity-65 ${
            !adminLogin
              ? "border-gold/70 bg-base-200 shadow-[0_8px_22px_rgb(7_59_49/8%)]"
              : "border-border-soft bg-base-100 hover:border-emerald/40"
          }`}
          disabled={busy || googleBusy || completeAdminOAuth}
          onClick={() => selectOption("marketplace")}
          type="button"
        >
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[0.75rem] transition ${!adminLogin ? "bg-emerald text-base-100" : "bg-base-200 text-muted"}`}>
            <UserRound aria-hidden="true" size={19} />
          </span>
          <span className="grid min-w-0 gap-0.5">
            <span className={`text-[0.78rem] font-extrabold ${!adminLogin ? "text-base-content" : "text-muted"}`}>
              Buyer / Seller
            </span>
            <span className="text-[0.65rem] leading-[1.4] text-muted">
              Shop, sell &amp; manage orders
            </span>
          </span>
        </button>
        <button
          aria-pressed={adminLogin}
          className={`flex items-center gap-3 rounded-[1rem] border p-3.5 text-left transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald disabled:cursor-wait disabled:opacity-65 ${
            adminLogin
              ? "border-gold/70 bg-base-200 shadow-[0_8px_22px_rgb(7_59_49/8%)]"
              : "border-border-soft bg-base-100 hover:border-emerald/40"
          }`}
          disabled={busy || googleBusy || completeAdminOAuth}
          onClick={() => selectOption("admin")}
          type="button"
        >
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[0.75rem] transition ${adminLogin ? "bg-emerald text-base-100" : "bg-base-200 text-muted"}`}>
            <ShieldCheck aria-hidden="true" size={19} />
          </span>
          <span className="grid min-w-0 gap-0.5">
            <span className={`text-[0.78rem] font-extrabold ${adminLogin ? "text-base-content" : "text-muted"}`}>
              Administrative Login
            </span>
            <span className="text-[0.65rem] leading-[1.4] text-muted">
              Official ID verification
            </span>
          </span>
        </button>
      </div>
      <p className="mb-4 mt-0 text-[0.68rem] leading-[1.55] text-muted">
        {adminLogin
          ? "Sign in with your existing administrator account and Official ID. Access is verified on the server; this form cannot grant an admin role."
          : "One secure sign-in for buyers and approved sellers. Your access is determined by your existing SellKoro account."}
      </p>
      <form aria-busy={busy} className="grid gap-4" onSubmit={submit}>
        {error ? <p className="m-0 rounded-[0.75rem] border border-error/40 bg-error/10 px-3.5 py-3 text-[0.73rem] font-bold leading-[1.5] text-error" role="alert">{error}</p> : null}
        {completeAdminOAuth ? <p className="m-0 rounded-[0.75rem] border border-emerald/30 bg-emerald/10 px-3.5 py-3 text-[0.73rem] font-bold text-emerald" role="status">Verifying administrator access…</p> : null}
        {notice ? <p className="m-0 rounded-[0.75rem] border border-gold/40 bg-gold/10 px-3.5 py-3 text-[0.73rem] font-bold text-gold" role="status">{notice}</p> : null}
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
        {adminLogin ? (
          <FieldWrapper id="auth-official-id" label="Official ID">
            <InputFrame>
              <IdCard aria-hidden="true" className="shrink-0" size={17} />
              <input
                aria-describedby="auth-official-id-hint"
                autoComplete="off"
                className="min-h-[45px] min-w-0 w-full bg-transparent text-[0.8rem] text-base-content outline-0 placeholder:text-muted/70"
                id="auth-official-id"
                maxLength={64}
                minLength={4}
                onChange={(event) => setOfficialId(event.target.value)}
                placeholder="Enter your official administrator ID"
                required
                type="text"
                value={officialId}
              />
            </InputFrame>
            <span className="text-[0.65rem] leading-[1.45] text-muted" id="auth-official-id-hint">
              Required only for administrative access. Verified against your administrator record.
            </span>
          </FieldWrapper>
        ) : null}
        <button
          className="mt-0.5 inline-flex min-h-[49px] items-center justify-center gap-2 rounded-[0.85rem] border border-emerald bg-emerald px-4 text-[0.78rem] font-extrabold text-base-100 transition hover:-translate-y-px hover:bg-emerald-light hover:shadow-[0_8px_18px_rgb(7_59_49/18%)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald disabled:cursor-wait disabled:opacity-65"
          disabled={busy || googleBusy || completeAdminOAuth}
          type="submit"
        >
          {busy ? <LoaderCircle aria-hidden="true" className="animate-spin" size={18} /> : null}
          {busy ? "Signing in..." : adminLogin ? "Log in as administrator" : "Log in"}
          {/* {!busy ? <ArrowRight aria-hidden="true" size={17} /> : null} */}
        </button>
      </form>
      {googleAuthEnabled && !adminLogin ? (
        <AlternativeAuth>
          <GoogleButton busy={googleBusy || busy} onClick={() => void signInWithGoogle()} />
        </AlternativeAuth>
      ) : null}
      {!adminLogin && !googleAuthEnabled ? (
        <p className="mt-4 mb-0 text-center text-[0.66rem] leading-[1.5] text-muted">
          Google sign-in is not enabled for this environment.
        </p>
      ) : null}
    </AuthShell>
  );
}

export function RegistrationForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = safeReturnPath(searchParams.get("returnTo"));
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || googleBusy) return;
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
      setError("The passwords do not match.");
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
      setSuccess("Your buyer account is ready. Taking you to your account…");
      router.replace("/account?welcome=1");
      router.refresh();
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function registerWithGoogle() {
    if (googleBusy || busy) return;
    setError("");
    clearAuthToken();
    setGoogleBusy(true);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: returnTo,
        newUserCallbackURL: "/account?welcome=1",
      });
      if (result.error) setError(result.error.message || "Google registration is unavailable.");
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setGoogleBusy(false);
    }
  }

  return (
    <AuthShell mode="register">
      <form aria-busy={busy} className="grid gap-4" onSubmit={submit}>
        {error ? <p className="m-0 rounded-[0.75rem] border border-error/40 bg-error/10 px-3.5 py-3 text-[0.73rem] font-bold leading-[1.5] text-error" role="alert">{error}</p> : null}
        {success ? <p className="m-0 rounded-[0.75rem] border border-emerald/30 bg-emerald/10 px-3.5 py-3 text-[0.73rem] font-bold text-emerald" role="status">{success}</p> : null}
        <FieldWrapper id="auth-name" label="Full name">
          <InputFrame>
            <UserRound aria-hidden="true" className="shrink-0" size={17} />
            <input
              autoComplete="name"
              className="min-h-[45px] min-w-0 w-full bg-transparent text-[0.8rem] text-base-content outline-0 placeholder:text-muted/70"
              id="auth-name"
              maxLength={120}
              minLength={2}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name"
              required
              value={name}
            />
          </InputFrame>
        </FieldWrapper>
        <EmailField onChange={setEmail} value={email} />
        <PasswordField
          autoComplete="new-password"
          id="auth-password"
          label="Password"
          minLength={8}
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
          minLength={8}
          onChange={setConfirmation}
          onToggle={() => setPasswordVisible((value) => !value)}
          value={confirmation}
          visible={passwordVisible}
        />
        <p className="m-0 rounded-r-[0.6rem] border-l-[3px] border-gold bg-base-200 px-3.5 py-3 text-[0.66rem] leading-[1.55] text-muted">
          New accounts start with buyer access. Seller access requires a separate application and admin approval; registration cannot select or grant a role.
        </p>
        <button
          className="inline-flex min-h-[49px] items-center justify-center gap-2 rounded-[0.85rem] border border-emerald bg-emerald px-4 text-[0.78rem] font-extrabold text-base-100 transition hover:-translate-y-px hover:bg-emerald-light hover:shadow-[0_8px_18px_rgb(7_59_49/18%)] disabled:cursor-wait disabled:opacity-65"
          disabled={busy || googleBusy}
          type="submit"
        >
          {busy ? <LoaderCircle aria-hidden="true" className="animate-spin" size={18} /> : null}
          {busy ? "Creating account..." : "Create account"}
          {/* {!busy ? <ArrowRight aria-hidden="true" size={17} /> : null} */}
        </button>
      </form>
      {googleAuthEnabled ? (
        <AlternativeAuth>
          <GoogleButton busy={googleBusy || busy} onClick={() => void registerWithGoogle()} />
        </AlternativeAuth>
      ) : (
        <p className="mt-4 mb-0 text-center text-[0.66rem] leading-[1.5] text-muted">Google sign-in is not enabled for this environment.</p>
      )}
    </AuthShell>
  );
}
