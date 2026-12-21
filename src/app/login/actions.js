"use server";

import { isOwner, neonAuth, ownerEmail } from "@/lib/auth";

export async function logout() {
  const auth = neonAuth();
  if (!auth || (await auth.signOut()).error) {
    throw new Error("Sign out failed. Please retry.");
  }
}

export async function authenticate(form) {
  const auth = neonAuth();
  const mode = form.get("mode");
  const email = String(form.get("email") || "").trim().toLowerCase();
  const code = String(form.get("code") || "").trim();
  const password = form.get("password");

  if (!ownerEmail()) {
    return { error: "Workspace setup is incomplete. Set POSTPAUSE_OWNER_EMAIL and redeploy." };
  }
  if (!auth) {
    return { error: "Sign-in setup is incomplete. Check the database and Neon Auth settings." };
  }
  if (!isOwner(email)) {
    return { error: "This email does not match the workspace owner. Check POSTPAUSE_OWNER_EMAIL in the deployed app." };
  }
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
