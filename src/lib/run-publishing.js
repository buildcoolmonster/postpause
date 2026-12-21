import { prisma } from "./prisma";
import config from "./config";
import { submitPost } from "./publish-post";
import { processQueue } from "./publishing-queue";

export function runPublishing({ userId, allUsers = false }) {
  return processQueue({
    db: prisma, userId, allUsers, apiKey: config.ai.apiKey,
    cost: config.ai.generationCost, submit: submitPost,
  });
}
