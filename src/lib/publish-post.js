import { UserService } from "@/lib/services/user";
import { buildPublishRequest } from "@/lib/publish-request";
import config from "@/lib/config";

async function triggerMuApiPublish(platform, payload) {
  const apiKey = config.ai.apiKey;
  const { endpoint, body } = buildPublishRequest(platform, payload);
  const res = await fetch(endpoint, {
    method: "POST",
    signal: AbortSignal.timeout(12000),
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`MuAPI submission failed: ${errText}`);
  }

  const data = await res.json();
  const requestId = data.request_id || data.id;
  if (!requestId) throw new Error("No publishing request ID received.");
  return String(requestId);
}

export async function submitPost(post) {
  // The local demo has no provider or credit ledger.
  if (!config.ai.apiKey) {
    if (!process.env.DATABASE_URL) return { status: "completed", error: null };
    return { status: "failed", error: "Publishing is not configured." };
  }
  const cost = config.ai.generationCost || 1;
  let accountId = post.accountId;
  if (!accountId || accountId === 101) {
    const response = await fetch("https://muapi.ai/api/social/accounts", {
      headers: { "x-api-key": config.ai.apiKey },
      signal: AbortSignal.timeout(5000),
    });
    const accounts = response.ok ? await response.json() : [];
    const platform = post.platform.replace("x_twitter", "x").replace("twitter", "x");
    const match = accounts.find(a => a.platform_name?.toLowerCase() === platform);
    if (!match) throw new Error("No connected account found for this channel.");
    accountId = Number(match.id);
  }

  await UserService.deductCredits(post.userId, cost);
  try {
    const requestId = await triggerMuApiPublish(post.platform, { ...post, accountId });
    return { accountId, status: "processing", requestId, error: null };
  } catch (error) {
    await UserService.addCredits(post.userId, cost);
    return { status: "failed", error: error.message };
  }
}
