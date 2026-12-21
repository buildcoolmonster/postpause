"use client";

import { APP_NAME } from "@/lib/brand";
import { useId, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  FiEye,
  FiEyeOff,
  FiGlobe,
  FiMail,
  FiUser,
  FiUserPlus,
} from "react-icons/fi";

import { MIN_PASSWORD_LENGTH } from "../../lib/password-policy.js";
import { authenticate } from "./actions";

/**
 * Editable brand, auth copy, and right-side showcase content.
 * Update these constants to customize all text on the login and signup pages.
 */
const AUTH_BRAND = {
  name: APP_NAME,
  sublabel: "STUDIO",
  copyright: `© ${new Date().getFullYear()} ${APP_NAME}`,
  language: "ENG",
  privacyNote: `By continuing, you acknowledge ${APP_NAME}'s Privacy Policy.`,
};

const AUTH_COPY = {
  login: {
    heading: "Welcome back!",
    subtitle: "Sign in to continue where you left off.",
    cta: "Login with Email",
    switchPrompt: "Don't have an account?",
    switchAction: "Sign up",
  },
  signup: {
    heading: "Create your account",
    subtitle: "Set up your workspace to start scheduling posts.",
    cta: "Sign up with Email",
    switchPrompt: "Already have an account?",
    switchAction: "Log in",
  },
  forgot: {
    heading: "Forgot your password?",
    subtitle: "Enter your account email to request a six-digit reset code.",
    cta: "Send reset code",
    switchAction: "Back to login",
  },
  reset: {
    heading: "Choose a new password",
    subtitle: "If an account exists, a reset code will arrive at",
    cta: "Reset password",
    switchAction: "Back to login",
  },
  verify: {
    heading: "Verify your email",
    subtitle: "Enter the six-digit code sent to",
    cta: "Verify email",
    switchPrompt: "",
    switchAction: "Back to login",
  },
};

const SHOWCASE_CONTENT = {
  imageSrc: "/auth-showcase.jpg",
  headline: "Plan, Schedule &\nPublish Every Post",
  subtitle:
    "Manage every social channel, AI draft, and publishing queue from one focused studio built for modern creators.",
  items: [
    {
      id: "publishing",
      text: "Scheduling multi-platform launch thread\nand creator reel",
      status: "Publishing...",
      tone: "active",
      opacityClass: "opacity-100",
    },
    {
      id: "drafts",
      status: "Done",
      tone: "done",
      opacityClass: "opacity-75",
    },
    {
      id: "queue",
      status: "Done",
      tone: "done",
      opacityClass: "opacity-45",
    },
  ],
};

function BrandMark() {
  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center gap-1 rounded-xl bg-gradient-to-br from-[#4f6df9] to-[#3451e5] shadow-sm shadow-blue-600/25"
    >
      <span className="h-4 w-1 rounded-full bg-white" />
      <span className="h-4 w-1 rounded-full bg-white" />
    </span>
  );
}

export default function LoginForm() {
  const pathname = usePathname();
  const [mode, setMode] = useState(() =>
    pathname === "/signup" ? "signup" : "login"
  );
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const emailId = useId();
  const passwordId = useId();
  const codeId = useId();

  const resetting = mode === "reset";
  const verifying = mode === "verify" || resetting;
  const signup = mode === "signup";
  const copy = AUTH_COPY[mode];

  const inputClass =
    "h-11 w-full rounded-xl border border-zinc-200/90 bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 shadow-[0_1px_2px_rgba(0,0,0,0.02)] outline-none transition focus:border-zinc-400 focus:ring-4 focus:ring-zinc-900/5 disabled:opacity-60";

  function switchMode(next) {
    setMode(next);
    setError("");
    setNotice("");
    setShowPassword(false);

    if (
      typeof window !== "undefined" &&
      (next === "login" || next === "signup") &&
      (window.location.pathname === "/login" ||
        window.location.pathname === "/signup")
    ) {
      window.history.replaceState(
        null,
        "",
        next === "signup" ? "/signup" : "/login"
      );
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (pending) return;

    const form = new FormData(event.currentTarget);
    if (event.nativeEvent.submitter?.value === "resend") {
      form.set("mode", resetting ? "forgot" : "resend");
      form.delete("password");
      form.delete("code");
    } else {
      form.set("mode", mode);
    }

    setPending(true);
    setError("");
    setNotice("");

    try {
      const result = await authenticate(form);
      if (result.error) setError(result.error);
      else if (result.resetRequested) {
        switchMode("reset");
        if (resetting) setNotice("If registered, check your inbox for a new code.");
      } else if (result.passwordChanged) {
        switchMode("login");
        setNotice("Password updated. Log in with your new password.");
      } else if (result.verify) switchMode("verify");
      else if (result.sent) setNotice("Check your inbox for a new code.");
      else if (result.verified) {
        switchMode("login");
        setNotice("Email verified. Log in to continue.");
      } else if (result.success) window.location.replace("/");
    } catch {
      setError(`Could not reach ${APP_NAME}. Please try again.`);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="h-dvh w-full overflow-y-auto bg-[#f5f6f8] text-zinc-950 [color-scheme:light]">
      <div className="grid min-h-full w-full lg:grid-cols-2 lg:gap-3.5 lg:p-3.5">
        {/* Left Auth Column */}
        <section className="flex min-h-full flex-col justify-between px-6 py-6 sm:px-10 sm:py-8 lg:px-10 lg:py-7">
          {/* Top Header */}
          <header className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <BrandMark />
              <div className="flex flex-col">
                <span className="text-[15px] leading-none font-bold tracking-tight text-zinc-950">
                  {AUTH_BRAND.name}
                </span>
                <span className="mt-1 text-[10px] leading-none font-medium tracking-[0.14em] text-zinc-500 uppercase">
                  {AUTH_BRAND.sublabel}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {copy.switchPrompt && (
                <span className="hidden text-xs text-zinc-500 sm:inline">
                  {copy.switchPrompt}
                </span>
              )}
              <button
                type="button"
                disabled={pending}
                onClick={() => switchMode(mode === "login" ? "signup" : "login")}
                className="cursor-pointer rounded-lg border border-zinc-200/90 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-900 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-zinc-50 disabled:opacity-60"
              >
                {copy.switchAction}
              </button>
            </div>
          </header>

          {/* Centered Form Area */}
          <div className="mx-auto my-auto w-full max-w-[360px] py-10">
            <div className="liquid-glass-card mx-auto mb-5 flex size-12 items-center justify-center rounded-2xl text-zinc-800 ring-4 ring-white/50">
              {verifying ? (
                <FiMail className="size-5" aria-hidden="true" />
              ) : signup ? (
                <FiUserPlus className="size-5" aria-hidden="true" />
              ) : (
                <FiUser className="size-5" aria-hidden="true" />
              )}
            </div>

            <h1 className="text-center text-[28px] leading-tight font-semibold tracking-tight text-zinc-950">
              {copy.heading}
            </h1>
            <p className="mt-1.5 text-center text-sm break-words text-zinc-500">
              {verifying ? `${copy.subtitle} ${email}.` : copy.subtitle}
            </p>

            <form onSubmit={submit} className="mt-7 space-y-3">
              {/* Keep email mounted so FormData includes it during verify and resend */}
              <div className={verifying ? "hidden" : "block"}>
                <label htmlFor={emailId} className="sr-only">
                  Email address
                </label>
                <input
                  id={emailId}
                  className={inputClass}
                  name="email"
                  type="email"
                  placeholder="Email address"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  readOnly={verifying || pending}
                  required
                />
              </div>

              {verifying && (
                <div>
                  <label htmlFor={codeId} className="sr-only">
                    Verification code
                  </label>
                  <input
                    id={codeId}
                    className={`${inputClass} text-center font-mono tracking-[0.25em]`}
                    name="code"
                    placeholder="000000"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                  />
                </div>
              )}
              {mode !== "verify" && mode !== "forgot" && (
                <div>
                  <label htmlFor={passwordId} className="sr-only">
                    {resetting ? "New password" : "Password"}
                  </label>
                  <div className="relative">
                    <input
                      key={mode}
                      id={passwordId}
                      className={`${inputClass} pr-10`}
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder={resetting ? "New password" : "Password"}
                      required
                      minLength={signup || resetting ? MIN_PASSWORD_LENGTH : 1}
                      maxLength={128}
                      autoComplete={
                        signup || resetting ? "new-password" : "current-password"
                      }
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      aria-pressed={showPassword}
                      className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center text-zinc-400 transition hover:text-zinc-700"
                    >
                      {showPassword ? (
                        <FiEyeOff className="size-4" aria-hidden="true" />
                      ) : (
                        <FiEye className="size-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {mode === "login" && (
                    <div className="mt-2 text-right">
                      <button type="button" disabled={pending} onClick={() => switchMode("forgot")}
                        className="cursor-pointer text-xs font-medium text-zinc-700 underline-offset-4 hover:underline">
                        Forgot password?
                      </button>
                    </div>
                  )}
                  {resetting && (
                    <p className="mt-2 text-xs text-zinc-500">Use at least {MIN_PASSWORD_LENGTH} characters.</p>
                  )}
                  {signup && (
                    <p className="mt-2 px-0.5 text-xs text-zinc-500">
                      Use at least {MIN_PASSWORD_LENGTH} characters. You&apos;ll verify your email
                      before entering the studio.
                    </p>
                  )}
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {error}
                </p>
              )}

              {notice && (
                <p
                  role="status"
                  className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700"
                >
                  {notice}
                </p>
              )}

              <button
                type="submit"
                disabled={pending}
                className="h-11 w-full cursor-pointer rounded-xl bg-[#09090b] text-sm font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.12)] transition hover:bg-zinc-800 active:scale-[0.99] disabled:opacity-60"
              >
                {pending ? "Please wait…" : copy.cta}
              </button>

              {verifying && (
                <button
                  type="submit"
                  disabled={pending}
                  value="resend"
                  formNoValidate
                  className="h-10 w-full cursor-pointer rounded-xl border border-zinc-200/90 bg-white text-xs font-medium text-zinc-700 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition hover:bg-zinc-50 disabled:opacity-60"
                >
                  {resetting ? "Resend reset code" : "Resend verification code"}
                </button>
              )}
            </form>

            <p className="mt-4 text-center text-xs text-zinc-500">
              {AUTH_BRAND.privacyNote}
            </p>
          </div>

          {/* Bottom Footer */}
          <footer className="flex items-center justify-between gap-4 text-xs">
            <span className="text-zinc-500">{AUTH_BRAND.copyright}</span>
            <span className="flex items-center gap-1.5 font-medium text-zinc-600">
              <FiGlobe className="size-3.5 text-zinc-500" aria-hidden="true" />
              <span>{AUTH_BRAND.language}</span>
            </span>
          </footer>
        </section>

        {/* Right Showcase Column */}
        <aside
          aria-label={`${APP_NAME} Studio preview`}
          className="relative hidden overflow-hidden rounded-[22px] border border-zinc-200/70 bg-[#eef2ff] select-none lg:flex"
        >
          <Image
            src={SHOWCASE_CONTENT.imageSrc}
            alt=""
            fill
            preload
            sizes="50vw"
            className="object-cover object-center"
          />

          <div className="relative z-10 flex h-full w-full flex-col justify-between p-10 xl:p-12">
            {/* Editorial Headline Block */}
            <div className="max-w-[380px]">
              <h2 className="text-[30px] leading-[1.14] font-semibold tracking-[-0.025em] whitespace-pre-line text-zinc-950 xl:text-[34px]">
                {SHOWCASE_CONTENT.headline}
              </h2>
              <p className="mt-3.5 text-[14px] leading-relaxed text-zinc-600 xl:text-[15px]">
                {SHOWCASE_CONTENT.subtitle}
              </p>
            </div>

            {/* Bottom Glass Activity Stack */}
            <div className="mt-auto flex flex-col gap-3">
              {SHOWCASE_CONTENT.items.map((item) => (
                <div
                  key={item.id}
                  className={`liquid-glass-refract-ring flex items-center gap-4 rounded-2xl border border-white/30 bg-white/18 px-5 py-4 shadow-[0_8px_30px_rgba(37,63,168,0.14),inset_0_1px_0_rgba(255,255,255,0.4)] ${item.opacityClass}`}
                >
                  <div
                    aria-hidden="true"
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/20 ring-1 ring-white/30"
                  >
                    <span className="size-3.5 rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.85)]" />
                  </div>

                  <div className="min-w-0 flex-1">
                    {item.text ? (
                      <p className="text-[13.5px] leading-snug whitespace-pre-line text-white">
                        {item.text}
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2" aria-hidden="true">
                        <span className="h-2 w-12 rounded-full bg-white/40" />
                        <span className="h-1.5 w-28 rounded-full bg-white/20" />
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2 text-[13px] font-medium text-white/95">
                    <span>{item.status}</span>
                    <span
                      aria-hidden="true"
                      className={
                        item.tone === "active"
                          ? "size-2 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.85)]"
                          : "size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]"
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
