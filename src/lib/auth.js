import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createNeonAuth } from "@neondatabase/auth/next/server";
import { prisma } from "./prisma";

export function neonAuth() {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl || !secret || secret.length < 32 || !process.env.DATABASE_URL) return null;
  return createNeonAuth({ baseUrl, cookies: { secret } });
}

// The scheduler also exposes the operator's shared MuAPI accounts.
export function isOwner(email) {
  const owner = process.env.POSTPAUSE_OWNER_EMAIL?.trim().toLowerCase();
  return Boolean(owner && email && owner === email.trim().toLowerCase());
}

export const getVerifiedSession = cache(async () => {
  const jar = await cookies();
  if (!jar.has("__Secure-neon-auth.session_token")) return null;
  const auth = neonAuth();
  if (!auth) return null;
  const { data, error } = await auth.getSession({ query: { disableCookieCache: "true" } });
  const identity = data?.user;
  if (error || !data?.session || identity?.emailVerified !== true || !isOwner(identity.email)) return null;

  // Preserve the scheduler's existing user ID and related posts and credits.
  const email = identity.email.toLowerCase();
  const user = await prisma.user.upsert({
    where: { email },
    create: { email, name: identity.name, emailVerified: new Date() },
    update: {},
    select: { id: true, email: true, name: true, image: true, credits: true }
  });
  return { user };
});
