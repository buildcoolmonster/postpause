"use server";

import {
  clearDevSessionCookie,
  createDevSessionCookie,
  getDevTestAuthConfig,
  isOwner,
  neonAuth,
  verifyDevCredentials,
} from "@/lib/auth";

export async function logout() {
  const dev = getDevTestAuthConfig();
  if (dev) await clearDevSessionCookie();
  const auth = neonAuth();
  if (!auth) {
    if (dev) return;
    throw new Error("Sign out failed. Please retry.");
  }
  if ((await auth.signOut()).error && !dev) {
    throw new Error("Sign out failed. Please retry.");
  }
}

export async function authenticate(form) {
  const dev = getDevTestAuthConfig();
  const auth = neonAuth();
  const mode = form.get("mode");
  const email = String(form.get("email") || "").trim().toLowerCase();
  const code = String(form.get("code") || "").trim();
  const password = form.get("password");

  if (dev && (!auth || email === dev.email)) {
    if (email !== dev.email) return { error: "Use the email address configured for this workspace." };
    if (mode === "verify") {
      if (!/^\d{6}$/.test(code) || code !== dev.code) {
        return { error: "That code is invalid or expired. Request a new one." };
      }
      return { verified: true };
    }
    if (mode === "resend") {
      return { sent: true };
    }
    if (typeof password !== "string" || !password || password.length > 128) {
      return { error: "Enter a password of up to 128 characters." };
    }
    if (mode === "signup") {
      if (password.length < 8) return { error: "Use at least 8 characters." };
      return { verify: true };
    }
    if (mode !== "login") return { error: "Invalid request." };
    if (!verifyDevCredentials(email, password)) {
      return { error: "Check your email and password." };
    }
    await createDevSessionCookie(dev.email);
    return { success: true };
  }

  if (!auth || !process.env.POSTPAUSE_OWNER_EMAIL?.trim()) {
    return { error: "Sign-in setup is incomplete. Configure Neon Auth and the workspace email." };
  }
  if (!isOwner(email)) return { error: "Use the email address configured for this workspace." };
  const unavailable = { error: "Authentication is unavailable. Please try again later." };

  try {
    if (mode === "verify") {
      if (!/^\d{6}$/.test(code)) return { error: "Enter the six-digit code." };
      const { error } = await auth.emailOtp.verifyEmail({ email, otp: code });
      if (error) return { error: "That code is invalid or expired. Request a new one." };
      return { verified: true };
    }
    if (mode === "resend") {
      const { error } = await auth.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
      return error ? { error: "Could not send a code. Wait a moment and retry." } : { sent: true };
    }
    if (typeof password !== "string" || !password || password.length > 128) {
      return { error: "Enter a password of up to 128 characters." };
    }
    if (mode === "signup") {
      if (password.length < 8) return { error: "Use at least 8 characters." };
      const { error } = await auth.signUp.email({ email, password, name: email.split("@")[0] });
      if (error) return { error: "Unable to create the account. If registered, log in." };
      return { verify: true };
    }
    if (mode !== "login") return { error: "Invalid request." };
    const { data, error } = await auth.signIn.email({ email, password });
    if (error?.code === "EMAIL_NOT_VERIFIED" || (!error && data?.user?.emailVerified === false)) {
      return { verify: true };
    }
    if (error?.status >= 500) return unavailable;
    if (error || data?.user?.emailVerified !== true) return { error: "Check your email and password." };
    return { success: true };
  } catch {
    return unavailable;
  }
}
