import { timingSafeEqual } from "node:crypto";
import { ownerEmail } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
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

  const email = ownerEmail();
  if (!email || !process.env.DATABASE_URL || !config.ai.apiKey) {
    return new Response("Publishing is not configured", { status: 503 });
  }
  try {
    const owner = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (!owner) return new Response("Workspace owner not found", { status: 503 });
    const counts = await runPublishing(owner.id);
    return Response.json(counts, { status: counts.errors || counts.failed ? 502 : 200 });
  } catch (error) {
    console.error("[PUBLISH_CRON]", error.message);
    return new Response("Publishing check failed", { status: 500 });
  }
}
