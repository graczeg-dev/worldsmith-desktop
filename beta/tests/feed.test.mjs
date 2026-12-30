import test from "node:test";
import assert from "node:assert/strict";
import { feed } from "../scripts/feed.mjs";
test("release channels use immutable edition-specific URLs with size and hash", () => {
  for (const edition of ["pro", "lite"]) {
    const f = feed(edition, "2.1.0", "beta-2.1.0", "package.json", "Notes");
    const d = f.releases[0].updateTo;
    assert.equal(f.currentRelease, d.version);
    assert(d.url.endsWith("/beta-2.1.0/" + edition + ".zip"));
    assert.equal(d.sha256.length, 64);
    assert(d.size > 0);
  }
  assert.throws(() => feed("pro", "1.0.0", "../other", "package.json", ""));
});
