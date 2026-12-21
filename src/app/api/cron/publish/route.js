import { timingSafeEqual } from "node:crypto";
import config from "@/lib/config";
import { runPublishing } from "@/lib/run-publishing";

export async function POST(request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || secret.length < 32) return new Response("Scheduler disabled", { status: 503 });
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(request.headers.get("authorization") || "");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return new Response("Unauthorized", { status: 401 });
  }

  if (!process.env.DATABASE_URL || !config.ai.apiKey) {
    return new Response("Publishing is not configured", { status: 503 });
  }
  try {
    const counts = await runPublishing({ allUsers: true });
    return Response.json(counts, { status: counts.errors || counts.failed ? 502 : 200 });
  } catch (error) {
    console.error("[PUBLISH_CRON]", error.message);
    return new Response("Publishing check failed", { status: 500 });
  }
}
