import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { APP_NAME, REPOSITORY_URL } from "../src/lib/brand.js";

const root = new URL("../", import.meta.url);
const read = path => readFileSync(new URL(path, root), "utf8").replaceAll("\r\n", "\n");
const readme = read("README.md");

test("PostPause branding, repository and package metadata agree", () => {
  const manifest = JSON.parse(read("package.json"));
  const lock = JSON.parse(read("package-lock.json"));
  assert.equal(APP_NAME, "PostPause");
  assert.equal(manifest.name, APP_NAME.toLowerCase());
  for (const entry of [lock, lock.packages[""]]) {
    assert.equal(entry.name, manifest.name);
    assert.equal(entry.version, manifest.version);
  }
  assert.equal(readme.split("\n")[0], `# ${APP_NAME}`);
  assert.ok(readme.includes(`git clone ${REPOSITORY_URL}.git\ncd ${manifest.name}\n`));
});

test("README environment example matches the template and local links use exact file names", () => {
  const block = readme.match(/```dotenv\n([\s\S]*?)\n```/);
  assert.ok(block);
  assert.equal(block[1], read(".env.example").trimEnd());
  for (const [, path] of readme.matchAll(/\]\(([^)]+)\)/g)) {
    if (path.includes("://") || path.startsWith("#")) continue;
    let dir = root;
    for (const part of path.split("/")) {
      assert.ok(readdirSync(dir).includes(part), `Check README link spelling: ${path}`);
      dir = new URL(part + "/", dir);
    }
  }
});
