"use server";

import { neonAuth } from "@/lib/auth";

import { signupPasswordError } from "../../lib/password-policy.js";

const unavailable = { error: "Authentication is unavailable. Please try again later." };

function failure(error, message) {
  if (error?.status === 429) return { error: "Too many attempts. Please wait and try again." };
  return error?.status >= 500 ? unavailable : { error: message };
}

export async function logout() {
  const auth = neonAuth();
  if (!auth || (await auth.signOut()).error) {
    throw new Error("Sign out failed. Please retry.");
  }
}

export async function authenticate(form) {
  if (typeof form?.get !== "function") return { error: "Invalid request." };
  const mode = form.get("mode");
  const email = String(form.get("email") || "").trim().toLowerCase();
  const code = String(form.get("code") || "").trim();
  const password = form.get("password");

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." };
  }

  try {
    const auth = neonAuth();
    if (!auth) return unavailable;
    if (mode === "forgot") {
      const { error } = await auth.emailOtp.sendVerificationOtp({ email, type: "forget-password" });
      // Keep the same response for registered and unknown addresses.
      if (error && error.code !== "USER_NOT_FOUND") {
        return failure(error, "Could not request a reset code. Please try again.");
      }
      return { resetRequested: true };
    }
    if (mode === "verify") {
      if (!/^\d{6}$/.test(code)) return { error: "Enter the six-digit code." };
      const { error } = await auth.emailOtp.verifyEmail({ email, otp: code });
      if (error) return failure(error, "That code is invalid or expired. Request a new one.");
      return { verified: true };
    }
    if (mode === "resend") {
      const { error } = await auth.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
      return error ? failure(error, "Could not send a code. Wait a moment and retry.") : { sent: true };
    }
    if (typeof password !== "string" || !password || password.length > 128) {
      return { error: "Enter a password of up to 128 characters." };
    }
    if (mode === "signup" || mode === "reset") {
      const issue = signupPasswordError(password, email);
      if (issue) return { error: issue };
      if (mode === "reset") {
        if (!/^\d{6}$/.test(code)) return { error: "Enter the six-digit reset code." };
        const { data, error } = await auth.emailOtp.resetPassword({ email, otp: code, password });
        if (error || !data?.success) return failure(error, "Could not reset your password. Check the code or request a new one.");
        return { passwordChanged: true };
      }
      const { error } = await auth.signUp.email({ email, password, name: email.split("@")[0] });
      if (error) return failure(error, "Unable to create the account. If registered, log in.");
      return { verify: true };
    }
    if (mode !== "login") return { error: "Invalid request." };
    const { data, error } = await auth.signIn.email({ email, password });
    if (error?.code === "EMAIL_NOT_VERIFIED" || (!error && data?.user?.emailVerified === false)) {
      return { verify: true };
    }
    if (error || data?.user?.emailVerified !== true) return failure(error, "Check your email and password.");
    return { success: true };
  } catch {
    return unavailable;
  }
}
