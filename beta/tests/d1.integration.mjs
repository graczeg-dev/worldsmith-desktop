import { Miniflare } from "miniflare";
import assert from "node:assert/strict";
import fs from "node:fs";
import { generateKeyPairSync, randomUUID } from "node:crypto";
import { valid } from "../desktop/policy.mjs";
const { privateKey, publicKey } = generateKeyPairSync("ed25519");
const origin = "https://staging.example.com";
const bindings = {
  CLERK_SECRET: "test",
  CLERK_PK: "pk_test_demo",
  CLERK_ISSUER: "https://example.com",
  LICENSE_PRIVATE: privateKey.export({ format: "pem", type: "pkcs8" }),
};
const mf = new Miniflare({
  workers: [
    {
      config: {
        name: "beta",
        compatibilityDate: "2026-01-01",
        manifest: {
          modulesRoot: process.cwd(),
          mainModule: "worker.js",
          modules: {
            "worker.js": {
              type: "esm",
              contents: fs.readFileSync("../bundle/worker.js", "utf8"),
            },
          },
        },
        env: {
          DB: { type: "d1", name: "test" },
          ...Object.fromEntries(
            Object.entries(bindings).map(([k, value]) => [
              k,
              { type: "text", value },
            ]),
          ),
        },
      },
    },
  ],
});
try {
  const db = await mf.getD1Database("DB");
  for (const line of fs
    .readFileSync("migrations/0001.sql", "utf8")
    .split(";")
    .filter((s) => s.trim()))
    await db.prepare(line.trim()).run();
  for (const sql of fs
    .readFileSync("migrations/0002.sql", "utf8")
    .trim()
    .split("\n"))
    await db.prepare(sql).run();
  const req = (endpoint, body) =>
    mf.dispatchFetch(origin + endpoint, {
      cf: { country: "US" },
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  assert.equal((await req("/code", {})).status, 401);
  const token = "01".repeat(32),
    device = randomUUID(),
    now = Math.floor(Date.now() / 1000);
  const hash = Buffer.from(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)),
  ).toString("hex");
  await db
    .prepare(
      "INSERT INTO applications(owner,email,details,status,created,agreement) VALUES('user_fixture','tester@example.com','{}','approved',1,'test')",
    )
    .run();
  await db.batch([
    db
      .prepare("INSERT INTO accounts(id,joined,trial_end) VALUES(?,?,?)")
      .bind("user_fixture", now, now + 900),
    db
      .prepare("INSERT INTO grants VALUES(?,?,?)")
      .bind(hash, "user_fixture", now + 90),
  ]);
  const responses = await Promise.all([
    req("/exchange", { token, device }),
    req("/exchange", { token, device }),
  ]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 401]);
  const data = await responses.find((r) => r.ok).json();
  assert(valid({ ...data, device, last: now }, { publicKey, origin }));
  assert((await req("/logout", { token: data.token, device })).ok);
  assert.equal(
    (await req("/refresh", { token: data.token, device })).status,
    401,
  );
  console.log(
    "Workerd + D1 passed: anonymous denial, concurrent single-use exchange, offline verification, logout",
  );
} finally {
  await mf.dispose();
}
