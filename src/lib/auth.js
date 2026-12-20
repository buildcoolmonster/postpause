import "server-only";
import { cache } from "react";
import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { createNeonAuth } from "@neon/auth/next/server";
import { prisma } from "./prisma";

const DEV_SESSION_COOKIE = "postpause_dev_session";
const DEV_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

function safeEqual(a, b) {
  const hashA = createHash("sha256").update(String(a)).digest();
  const hashB = createHash("sha256").update(String(b)).digest();
  return timingSafeEqual(hashA, hashB);
}

// Keep existing deployments working while they migrate environment variables.
function setting(key) {
  return process.env[`POSTPAUSE_${key}`] ?? process.env[`POSTPOSE_${key}`];
}

export function ownerEmail() {
  return setting("OWNER_EMAIL")?.trim().toLowerCase();
}

export function getDevTestAuthConfig() {
  if (process.env.NODE_ENV !== "development") return null;
  if (setting("DEV_TEST_LOGIN") !== "true") return null;
  const email = setting("DEV_TEST_EMAIL")?.trim().toLowerCase();
  const password = setting("DEV_TEST_PASSWORD");
  const secret = setting("DEV_TEST_SECRET");
  if (!email || !password || !secret || secret.length < 32) return null;
  const code = (setting("DEV_TEST_CODE") || "123456").trim();
  return { email, password, code, secret };
}

function signDevSession(email, secret) {
  const expiresAt = Date.now() + DEV_SESSION_MAX_AGE_SECONDS * 1000;
  const payload = Buffer.from(`${email}:${expiresAt}`, "utf8").toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function verifyDevSession(token, expectedEmail, secret) {
  if (typeof token !== "string" || !token.includes(".")) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;
  if (!payload || !signature) return false;
  const expectedSig = createHmac("sha256", secret).update(payload).digest("base64url");
  if (!safeEqual(signature, expectedSig)) return false;

  const decoded = Buffer.from(payload, "base64url").toString("utf8");
  const lastColon = decoded.lastIndexOf(":");
  if (lastColon === -1) return false;
  const email = decoded.slice(0, lastColon);
  const expiresAt = Number(decoded.slice(lastColon + 1));
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return false;
  return email === expectedEmail;
}

export function verifyDevCredentials(email, password) {
  const dev = getDevTestAuthConfig();
  if (!dev || typeof password !== "string") return false;
  const normalizedEmail = String(email || "").trim().toLowerCase();
  return safeEqual(normalizedEmail, dev.email) && safeEqual(password, dev.password);
}

export async function createDevSessionCookie(email) {
  const dev = getDevTestAuthConfig();
  if (!dev) throw new Error("Development test login is disabled.");
  const jar = await cookies();
  jar.set(DEV_SESSION_COOKIE, signDevSession(email.toLowerCase(), dev.secret), {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    maxAge: DEV_SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearDevSessionCookie() {
  const jar = await cookies();
  jar.delete(DEV_SESSION_COOKIE);
}

export function neonAuth() {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl || !secret || secret.length < 32 || !process.env.DATABASE_URL) return null;
  return createNeonAuth({ baseUrl, cookies: { secret } });
}

// The scheduler also exposes the operator's shared MuAPI accounts.
export function isOwner(email) {
  const owner = ownerEmail();
  return Boolean(owner && email && owner === email.trim().toLowerCase());
}

export const getVerifiedSession = cache(async () => {
  const jar = await cookies();
  if (jar.has("__Secure-neon-auth.session_token")) {
    const auth = neonAuth();
    if (auth) {
      const { data, error } = await auth.getSession({ query: { disableCookieCache: "true" } });
      const identity = data?.user;
      if (!error && data?.session && identity?.emailVerified === true && isOwner(identity.email)) {
        // Preserve the scheduler's existing user ID and related posts and credits.
        const email = identity.email.toLowerCase();
        const user = await prisma.user.upsert({
          where: { email },
          create: { email, name: identity.name, emailVerified: new Date() },
          update: {},
          select: { id: true, email: true, name: true, image: true, credits: true }
        });
        return { user };
      }
    }
  }

  const dev = getDevTestAuthConfig();
  if (dev && verifyDevSession(jar.get(DEV_SESSION_COOKIE)?.value, dev.email, dev.secret)) {
    if (process.env.DATABASE_URL) {
      try {
        const user = await prisma.user.upsert({
          where: { email: dev.email },
          create: { email: dev.email, name: "Test Creator", emailVerified: new Date(), credits: 100 },
          update: {},
          select: { id: true, email: true, name: true, image: true, credits: true }
        });
        return { user };
      } catch {
        // Fall back to static dev session when PostgreSQL is unavailable locally.
      }
    }
    return {
      user: {
        id: "dev-test-user",
        email: dev.email,
        name: "Test Creator",
        image: null,
        credits: 100,
      },
    };
  }

  return null;
});
