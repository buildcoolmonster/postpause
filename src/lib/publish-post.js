import { isOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listAccounts, publishingAccount } from "@/lib/integrations/social-manager";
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
  if (!config.ai.apiKey) return { status: "failed", error: "Publishing is not configured." };
  const cost = config.ai.generationCost || 1;
  const user = await prisma.user.findUnique({ where: { id: post.userId }, select: { email: true } });
  const accounts = await listAccounts(user?.email, config.ai.apiKey, isOwner(user?.email));
  const account = publishingAccount(accounts, post);
  if (!account) throw new Error("Reconnect or select your own account for this channel.");
  const accountId = account.id;

  await UserService.deductCredits(post.userId, cost);
  try {
    const requestId = await triggerMuApiPublish(post.platform, { ...post, accountId });
    return { accountId, status: "processing", requestId, error: null };
  } catch (error) {
    await UserService.addCredits(post.userId, cost);
    return { status: "failed", error: error.message };
  }
}
