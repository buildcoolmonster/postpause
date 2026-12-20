import { prisma } from "./prisma";
import config from "./config";
import { submitPost } from "./publish-post";
import { processQueue } from "./publishing-queue";

export function runPublishing(userId) {
  return processQueue({
    db: prisma, userId, apiKey: config.ai.apiKey,
    cost: config.ai.generationCost, submit: submitPost,
  });
}
