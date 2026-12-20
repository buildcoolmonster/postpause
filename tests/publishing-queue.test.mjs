import test from "node:test";
import assert from "node:assert/strict";
import { completion, processQueue } from "../src/lib/publishing-queue.js";

test("store only reported metrics and a valid publish URL", () => {
  const data = completion({ output: { url: "https://example.org/post", likes: "7",
    metrics: { impressions: 42, comments: 0, shares: -1 }, privateData: "ignored" } });
  assert.deepEqual(data.publishResult, { impressions: 42, likes: 7, comments: 0 });
  assert.equal(data.publishedUrl, "https://example.org/post");
  assert.deepEqual(completion({ output: { url: "https://example.org" } }).publishResult, {});
});

test("query only the owner's due social posts and skip a lost claim", async () => {
  const scheduledPost = {
    async findMany({ where }) {
      assert.equal(where.userId, "owner");
      assert.equal(where.platform.not, "calendar");
      if (where.status === "processing") return [];
      assert.equal(where.status, "scheduled");
      assert.ok(where.scheduledAt.lte instanceof Date);
      return [{ id: "post", title: "Hello", updatedAt: new Date(0) }];
    },
    async updateMany({ where }) {
      assert.equal(where.status, "scheduled");
      assert.equal(where.updatedAt.getTime(), 0);
      return { count: 0 };
    },
  };
  const result = await processQueue({ db: { scheduledPost }, userId: "owner", apiKey: "test",
    submit: () => assert.fail("must not publish after losing a claim") });
  assert.equal(result.skipped, 1);
  assert.equal(result.errors, 0);
});

test("overlapping failed status checks refund once", async () => {
  let pending = true;
  let refunds = 0;
  const db = {
    scheduledPost: {
      async findMany({ where }) {
        return where.status === "processing"
          ? [{ id: "post", userId: "owner", requestId: "job", updatedAt: new Date() }] : [];
      },
      async updateMany({ data }) {
        if (data.updatedAt) return { count: 1 };
        if (!pending) return { count: 0 };
        pending = false;
        return { count: 1 };
      },
    },
    user: { async update({ data }) { refunds += data.credits.increment; } },
    $transaction: fn => fn(db),
  };
  const run = () => processQueue({ db, userId: "owner", apiKey: "test", cost: 1,
    fetchResult: async () => Response.json({ status: "failed" }) });
  const results = await Promise.all([run(), run()]);
  assert.equal(refunds, 1);
  assert.equal(results[0].errors + results[1].errors, 0);
});
