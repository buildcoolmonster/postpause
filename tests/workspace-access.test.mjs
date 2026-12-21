import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { listAccounts, publishingAccount, OWNER_ACCOUNTS } from "../src/lib/integrations/social-manager.js";
import { connectSocial } from "../src/lib/integrations/connect.js";
import { MediaStore } from "../src/lib/media-store.js";
import { processQueue } from "../src/lib/publishing-queue.js";

test("Neon signup, verification and login work independently of the owner email", async t => {
  // Use the installed Neon SDK with a simulated HTTP transport and request context.
  const mocks = {
    "server-only": "",
    "next/headers": `
      export const cookies = async () => new Map([["__Secure-neon-auth.session_token", "test"]]);
      export const headers = async () => new Headers({ origin: "http://localhost:3000" });
    `,
    "./prisma": "export const prisma = { user: { findUnique: async () => null, upsert: async ({where}) => where } };",
  };
  const hooks = registerHooks({
    resolve(name, context, next) {
      if (Object.hasOwn(mocks, name)) {
        return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(mocks[name]) };
      }
      if (name === "next/server") name += ".js";
      if (name === "@/lib/auth") name = new URL("../src/lib/auth.js", import.meta.url).href;
      return next(name, context);
    },
  });
  t.after(() => hooks.deregister());
  const original = process.env;
  process.env = {
    ...original, POSTPAUSE_OWNER_EMAIL: "admin@example.invalid", DATABASE_URL: "postgresql://localhost/test",
    NEON_AUTH_BASE_URL: "https://auth.example.invalid/auth", NEON_AUTH_COOKIE_SECRET: "a".repeat(64),
  };
  t.after(() => { process.env = original; });
  const user = { email: "member@example.invalid", emailVerified: false };
  t.mock.method(globalThis, "fetch", async url => {
    assert.equal(new URL(url).hostname, "auth.example.invalid");
    if (throttle) return Response.json({ message: "limited" }, { status: 429 });
    if (url.endsWith("/email-otp/reset-password")) return Response.json({ success: true });
    if (url.endsWith("/verify-email")) user.emailVerified = true;
    return Response.json({ user, session: { id: "test" } });
  });
  const { authenticate } = await import("../src/app/login/actions.js");
  const { getVerifiedSession, isOwner } = await import("../src/lib/auth.js");
  let throttle = false;
  const submit = (mode, password = mode === "signup" ? "example test passphrase" : "test-password") => authenticate(new URLSearchParams({
    mode, email: user.email, password, code: "123456",
  }));
  assert.equal(isOwner(user.email), false);
  assert.equal(isOwner("admin@example.invalid"), true);
  assert.match((await submit("signup", "short")).error, /15 characters/);
  assert.match((await submit("signup", user.email)).error, /predictable/);
  assert.match((await submit("signup", "1234567890123456")).error, /predictable/);
  assert.equal(fetch.mock.calls.length, 0);
  throttle = true;
  for (const mode of ["login", "signup", "verify", "resend", "forgot"]) {
    assert.match((await submit(mode)).error, /Too many attempts/);
  }
  throttle = false;
  assert.deepEqual(await submit("forgot"), { resetRequested: true });
  const lastRequest = () => fetch.mock.calls.at(-1).arguments;
  assert.equal(JSON.parse(lastRequest()[1].body).type, "forget-password");
  assert.match((await submit("reset", "short")).error, /15 characters/);
  assert.deepEqual(await submit("reset", "example test passphrase"), { passwordChanged: true });
  assert.match(lastRequest()[0], /email-otp\/reset-password$/);
  assert.deepEqual(JSON.parse(lastRequest()[1].body), {
    email: user.email, otp: "123456", password: "example test passphrase",
  });
  assert.deepEqual(await submit("signup"), { verify: true });
  assert.equal(await getVerifiedSession(), null);
  assert.deepEqual(await submit("resend"), { sent: true });
  assert.deepEqual(await submit("verify"), { verified: true });
  assert.deepEqual(await submit("login"), { success: true });
  assert.equal((await getVerifiedSession()).user.email, user.email);
  delete process.env.POSTPAUSE_OWNER_EMAIL;
  delete process.env.POSTPOSE_OWNER_EMAIL;
  assert.deepEqual(await submit("login"), { success: true });
  assert.equal((await getVerifiedSession()).user.email, user.email);
});

test("members only see and publish through their own connected accounts", async t => {
  const email = "member@example.invalid";
  const requests = [];
  t.mock.method(globalThis, "fetch", async url => {
    requests.push(url);
    return Response.json(url === OWNER_ACCOUNTS ? [{ id: 3, platform_name: "x" }] : [
      { id: 1, platform_name: "x", external_user_id: email, accessToken: "private" },
      { id: 2, platform_name: "x", external_user_id: "elsewhere@example.invalid" },
    ]);
  });
  const accounts = await listAccounts(email, "test");
  assert.equal(requests.length, 1);
  assert.equal(new URL(requests[0]).searchParams.get("external_user_id"), email);
  assert.deepEqual(accounts.map(a => a.id), [1]);
  assert.equal(accounts[0].accessToken, undefined);
  assert.equal(publishingAccount(accounts, { accountId: 1, platform: "x" }).id, 1);
  assert.equal(publishingAccount(accounts, { accountId: 1, platform: "youtube" }), undefined);
  assert.equal(publishingAccount(accounts, { accountId: 3, platform: "x" }), undefined);
  const admin = await listAccounts("admin@example.invalid", "test", true);
  assert.deepEqual(admin.map(a => a.id), [3]);
});

test("fallback media cannot be renamed or deleted by another user", () => {
  const asset = MediaStore.add({ userId: "a", name: "Photo" });
  assert.equal(MediaStore.update(asset.id, "b", { name: "Changed" }), null);
  assert.equal(MediaStore.delete(asset.id, "b"), false);
  assert.equal(MediaStore.getAll("a")[0].name, "Photo");
  assert.equal(MediaStore.delete(asset.id, "a"), true);
});

test("only an explicit global run can check the queue without a user ID", async () => {
  const queries = [];
  const db = { scheduledPost: { findMany: async ({ where }) => { queries.push(where); return []; } } };
  await assert.rejects(processQueue({ db, apiKey: "test" }));
  await processQueue({ db, apiKey: "test", allUsers: true });
  assert.equal(queries.length, 2);
  assert.ok(queries.every(query => !("userId" in query) && query.platform.not === "calendar"));
});

test("MuAPI connection errors stay private and only owners can use the shared fallback", async t => {
  const options = { platform: "linkedin", email: "member@example.invalid", apiKey: "test", redirect: "https://example.invalid/integrations" };
  t.mock.method(console, "warn", () => {});
  let status = 404;
  const fetchMock = t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(init.redirect, "manual");
    if (url.startsWith("https://muapi.ai/")) return Response.redirect("https://example.invalid/owner", 307);
    assert.equal(JSON.parse(init.body).external_user_id, options.email);
    if (status === 200) return Response.json({ url: "https://example.invalid/member" });
    return new Response("private provider details", { status });
  });
  assert.match((await connectSocial(options)).error, /LinkedIn/);
  assert.equal(fetchMock.mock.calls.length, 1);
  assert.equal((await connectSocial({ ...options, owner: true })).url, "https://example.invalid/owner");
  status = 401;
  assert.match((await connectSocial(options)).error, /API key/);
  status = 429;
  assert.equal((await connectSocial({ ...options, owner: true })).status, 429);
  status = 500;
  assert.doesNotMatch((await connectSocial(options)).error, /private/);
  status = 200;
  assert.equal((await connectSocial(options)).url, "https://example.invalid/member");
});
