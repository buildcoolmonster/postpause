import { CALENDAR_ONLY, hasPostText } from "./post-content.js";

export function completion(result) {
  const raw = result.output ?? result.outputs;
  const output = (Array.isArray(raw) ? raw[0] : raw) ?? {};
  const url = typeof output === "string" ? output : output.url || output.youtube_url ||
    output.tiktok_url || output.x_url || output.instagram_url || output.facebook_url ||
    output.linkedin_url || output.threads_url || output.pinterest_url;

  // Only keep analytics fields, never arbitrary provider metadata.
  const publishResult = {};
  for (const key of ["impressions", "views", "likes", "comments", "shares", "clicks", "reach"]) {
    const value = output.metrics?.[key] ?? output[key] ?? result.metrics?.[key];
    if ((typeof value === "number" || (typeof value === "string" && value.trim())) &&
        Number.isSafeInteger(Number(value)) && Number(value) >= 0) {
      publishResult[key] = Number(value);
    }
  }
  return {
    status: "completed", error: null, publishResult,
    publishedUrl: typeof url === "string" && /^https?:\/\//i.test(url) ? url : null,
  };
}

async function dispatch(db, post, submit) {
  const claim = await db.scheduledPost.updateMany({
    where: { id: post.id, status: "scheduled", updatedAt: post.updatedAt },
    data: { status: "processing", requestId: null, error: null },
  });
  if (!claim.count) return "skipped";

  let data;
  try {
    if (!hasPostText(post)) throw new Error("Add a title or caption before publishing.");
    data = await submit(post);
  } catch (error) {
    data = { status: "failed", error: error.message || "Publishing failed" };
  }
  // Never retry submission automatically after an ambiguous database failure.
  await db.scheduledPost.update({ where: { id: post.id }, data });
  return data.status === "failed" ? "failed" : "submitted";
}

async function poll(db, post, apiKey, cost, fetchResult) {
  const where = { id: post.id, status: "processing", requestId: post.requestId, updatedAt: post.updatedAt };
  // Rotate even temporarily unavailable jobs to the back of the polling queue.
  const claim = await db.scheduledPost.updateMany({ where, data: { updatedAt: new Date() } });
  if (!claim.count) return "skipped";
  const res = await fetchResult(
    `https://api.muapi.ai/api/v1/predictions/${encodeURIComponent(post.requestId)}/result`,
    { headers: { "x-api-key": apiKey }, cache: "no-store", signal: AbortSignal.timeout(8000) }
  );
  if (!res.ok) throw new Error(`MuAPI status ${res.status}`);
  const result = await res.json();
  const status = result.status || result.state;
  const pending = { id: post.id, status: "processing", requestId: post.requestId };
  if (status === "completed" || status === "succeeded") {
    const updated = await db.scheduledPost.updateMany({ where: pending, data: completion(result) });
    return updated.count ? "completed" : "skipped";
  }
  if (status !== "failed") return "pending";

  return db.$transaction(async tx => {
    const updated = await tx.scheduledPost.updateMany({
      where: pending,
      data: { status: "failed", error: String(result.error || "Publishing failed") },
    });
    if (!updated.count) return "skipped";
    await tx.user.update({ where: { id: post.userId }, data: { credits: { increment: cost } } });
    return "failed";
  });
}

export async function processQueue({ db, userId, allUsers = false, apiKey, cost, submit, fetchResult = fetch }) {
  if ((!userId && !allUsers) || !apiKey) throw new Error("Publishing is not configured.");
  const scope = { platform: { not: CALENDAR_ONLY } };
  if (userId) scope.userId = userId;
  const [due, processing] = await Promise.all([
    db.scheduledPost.findMany({
      where: { ...scope, status: "scheduled", scheduledAt: { lte: new Date() } },
      orderBy: { scheduledAt: "asc" }, take: 5,
    }),
    db.scheduledPost.findMany({
      where: { ...scope, status: "processing", requestId: { not: null } },
      orderBy: { updatedAt: "asc" }, take: 10,
    }),
  ]);
  const results = await Promise.allSettled([
    ...due.map(post => dispatch(db, post, submit)),
    ...processing.map(post => poll(db, post, apiKey, cost, fetchResult)),
  ]);
  const counts = { submitted: 0, completed: 0, pending: 0, failed: 0, skipped: 0, errors: 0 };
  for (const result of results) {
    if (result.status === "fulfilled") counts[result.value]++;
    else {
      counts.errors++;
      console.error("[PUBLISH_QUEUE]", result.reason?.message);
    }
  }
  return counts;
}
