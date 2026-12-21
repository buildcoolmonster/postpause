import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createNeonAuth } from "@neon/auth/next/server";
import { prisma } from "./prisma";

// Older deployments used the previous spelling of the owner variable.
function ownerEmail() {
  const email = (process.env.POSTPAUSE_OWNER_EMAIL ?? process.env.POSTPOSE_OWNER_EMAIL)?.trim();
  // Dashboard values can contain literal quotes when copied from a dotenv file.
  return email?.replace(/^(['"])(.*)\1$/, "$2").trim().toLowerCase();
}

export function neonAuth() {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl || !secret || secret.length < 32 || !process.env.DATABASE_URL) return null;
  if (!URL.canParse(baseUrl)) return null;
  const url = new URL(baseUrl);
  if (url?.protocol !== "https:" || url.username || url.password) return null;
  return createNeonAuth({ baseUrl, cookies: { secret } });
}

// The scheduler also exposes the operator's shared MuAPI accounts.
export function isOwner(email) {
  const owner = ownerEmail();
  return Boolean(owner && email && owner === email.trim().toLowerCase());
}

export const getVerifiedSession = cache(async () => {
  const jar = await cookies();
  if (!jar.has("__Secure-neon-auth.session_token")) return null;
  const auth = neonAuth();
  if (!auth) return null;

  const { data, error } = await auth.getSession({ query: { disableCookieCache: "true" } });
  const identity = data?.user;
  if (error || !data?.session || identity?.emailVerified !== true || !identity?.email?.trim()) {
    return null;
  }

  const email = identity.email.trim().toLowerCase();
  const lookup = {
    where: { email },
    select: { id: true, email: true, name: true, image: true, credits: true },
  };
  const user = await prisma.user.findUnique(lookup) ?? await prisma.user.upsert({
    ...lookup,
    create: { email, name: identity.name, emailVerified: new Date() },
    update: { email },
  });
  return { user };
});
