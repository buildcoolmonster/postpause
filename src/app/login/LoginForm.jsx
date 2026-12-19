"use client";

import { useState } from "react";

import { authenticate } from "./actions";

export default function LoginForm() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const verifying = mode === "verify";
  const signup = mode === "signup";
  const input = "mt-2 block w-full rounded-lg border border-zinc-300 bg-white px-3 py-3 text-base outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100";

  function switchMode(next) {
    setMode(next);
    setError("");
    setNotice("");
  }

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    form.set("mode", event.nativeEvent.submitter?.value === "resend" ? "resend" : mode);
    setPending(true);
    setError("");
    setNotice("");
    try {
      const result = await authenticate(form);
      if (result.error) setError(result.error);
      else if (result.verify) switchMode("verify");
      else if (result.sent) setNotice("Check your inbox for a new code.");
      else if (result.verified) {
        switchMode("login");
        setNotice("Email verified. Log in to continue.");
      } else if (result.success) window.location.replace("/");
    } catch {
      setError("Could not reach PostPause. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="h-dvh overflow-y-auto bg-[#f5f5fa] text-zinc-950 [color-scheme:light]">
      <div className="mx-auto flex min-h-full max-w-[460px] items-center p-5">
        <section className="w-full rounded-3xl border border-zinc-200 bg-white p-7 shadow-sm sm:p-10">
          <div className="mb-9 flex items-center gap-2 text-lg font-bold">
            <span aria-hidden className="flex size-8 items-center justify-center gap-1 rounded-lg bg-violet-700">
              <span className="h-4 w-1 rounded bg-white" /><span className="h-4 w-1 rounded bg-white" />
            </span>PostPause
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {verifying ? "Verify your email" : signup ? "Create your account" : "Log in to PostPause"}
          </h1>
          {verifying && <p className="mt-3 break-words text-sm text-zinc-600">Enter the six-digit code sent to {email}.</p>}
          <form onSubmit={submit} className="mt-6 space-y-5 text-sm font-medium">
            <label className={verifying ? "hidden" : "block"}>Email address
              <input className={input} name="email" type="email" autoComplete="email" value={email}
                onChange={e => setEmail(e.target.value)} readOnly={verifying || pending} required />
            </label>
            {verifying ? (
              <label className="block">Verification code
                <input className={input} name="code" inputMode="numeric" autoComplete="one-time-code"
                  pattern="[0-9]{6}" maxLength={6} required />
              </label>
            ) : (
              <label className="block">Password
                <input key={mode} className={input} type="password" name="password" required
                  minLength={signup ? 8 : 1} maxLength={128} autoComplete={signup ? "new-password" : "current-password"} />
                {signup && <span className="mt-2 block text-xs text-zinc-500">Use at least 8 characters. Verify your email before accessing the workspace.</span>}
              </label>
            )}
            {error && <p role="alert" className="text-red-700">{error}</p>}
            {notice && <p role="status" className="text-emerald-700">{notice}</p>}
            <button disabled={pending} className="w-full rounded-lg bg-violet-700 py-3 font-semibold text-white hover:bg-violet-800 disabled:opacity-60">
              {pending ? "Please wait…" : verifying ? "Verify email" : signup ? "Sign up" : "Log in"}
            </button>
            {verifying && <button disabled={pending} value="resend" formNoValidate className="w-full text-violet-700">Resend code</button>}
          </form>
          <div className="mt-6 text-center text-sm text-zinc-600">
            {verifying ? "" : signup ? "Already registered? " : "New to PostPause? "}
            <button type="button" disabled={pending} className="font-semibold text-violet-700 hover:underline"
              onClick={() => switchMode(mode === "login" ? "signup" : "login")}>
              {verifying ? "Back to login" : signup ? "Log in" : "Sign up"}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
