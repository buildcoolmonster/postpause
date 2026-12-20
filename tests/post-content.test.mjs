import test from "node:test";
import assert from "node:assert/strict";
import { CALENDAR_ONLY, hasPostText, resolvePostContent } from "../src/lib/post-content.js";
import { buildPublishRequest } from "../src/lib/publish-request.js";

test("one word in either text field is sufficient without an attachment", () => {
  assert.equal(hasPostText({ title: "Hi" }), true);
  assert.equal(hasPostText({ description: "Hi" }), true);
  assert.equal(hasPostText({ title: " ", description: "\n", mediaUrl: "image.jpg", tags: "tag" }), false);
});

test("validate the effective text separately for every selected channel", () => {
  const base = { platformOverrides: { linkedin: { description: "Hello" } } };
  assert.equal(hasPostText(resolvePostContent(base, "linkedin")), true);
  assert.equal(hasPostText(resolvePostContent(base, "threads")), false);
  assert.equal(hasPostText(resolvePostContent(base, CALENDAR_ONLY)), false);
});

test("text-only requests omit media and preserve the caption", () => {
  for (const platform of ["x_twitter", "linkedin", "facebook", "threads"]) {
    const content = resolvePostContent({ description: "Hello", mediaUrl: "  " }, platform);
    const { body } = buildPublishRequest(platform, { ...content, accountId: 42 });
    assert.equal(body.caption, "Hello");
    assert.equal("media_url" in body, false);
  }
});

test("an attached image is preserved", () => {
  const { body } = buildPublishRequest("linkedin", { accountId: 42, title: "Hello", mediaUrl: "image.jpg" });
  assert.equal(body.media_url, "image.jpg");
});

test("a calendar-only post cannot be sent to a default social channel", () => {
  assert.throws(() => buildPublishRequest(CALENDAR_ONLY, { description: "Hello" }), /Unsupported/);
});
