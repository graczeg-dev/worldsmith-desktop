import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { generateKeyPairSync, randomUUID } from "node:crypto";
import fs from "node:fs";
import { route } from "../worker.mjs";
import { allowed, valid } from "../desktop/policy.mjs";
const DAY = 86400,
  t = 1800000000,
  origin = "https://beta.example.com";
const { publicKey, privateKey } = generateKeyPairSync("ed25519");
function fixture() {
  const db = new DatabaseSync(":memory:");
  db.exec(fs.readFileSync("migrations/0001.sql", "utf8"));
  const DB = {
    prepare: (s) => ({
      bind: (...v) => {
        let q = db.prepare(s);
        return {
          first: () => q.get(...v),
          run: () => q.run(...v),
          all: () => ({ results: q.all(...v) }),
        };
      },
    }),
    batch: (qs) => qs.map((q) => q.run()),
  };
  const env = {
    DB,
    LICENSE_PRIVATE: privateKey.export({ type: "pkcs8", format: "pem" }),
    CLERK_PK: "pk_test_fixture",
    CLERK_ISSUER: "https://example.com",
    CLERK_SECRET: "mock",
  };
  const call = (path, body = {}, time = t, id = "user_A") =>
    route(
      new Request(origin + "/" + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
      env,
      async () => id && { id, joined: t, admin: id === "user_owner" },
      time,
    );
  const issue = async (time = t) => ({
    device: randomUUID(),
    token: (await (await call("code", {}, time)).json()).code,
  });
  const login = async (time = t) => {
    const data = await issue(time);
    return {
      device: data.device,
      last: time,
      ...(await (await call("exchange", data, time)).json()),
    };
  };
  return { db, call, issue, login, env };
}
const ok = (s, time = t) => valid(s, { origin, publicKey }, time);
test("trial starts at signup, regardless of device or reinstall", async () => {
  const { login } = fixture();
  const a = await login(),
    b = await login(t + 29 * DAY);
  assert.equal(a.end, t + 30 * DAY);
  assert.equal(a.end, b.end);
  assert(ok(b, b.end - 1));
  assert(!ok(b, b.end));
  assert.equal((await login(b.end)).license, null);
});
test("one-time code expires and cannot be replayed", async () => {
  const { call, issue } = fixture(),
    c = await issue();
  assert.equal((await call("exchange", c)).status, 200);
  assert.equal((await call("exchange", c)).status, 401);
  assert.equal((await call("exchange", await issue(), t + 180)).status, 401);
});
test("offline ticket binds issuer, signature, device and clock", async () => {
  const a = await fixture().login();
  assert(ok(a));
  assert(!ok(a, t + 7 * DAY));
  assert(!ok({ ...a, device: randomUUID() }));
  assert(!ok({ ...a, license: "broken" }));
  assert(!ok({ ...a, last: t + 80 }));
  assert(!valid(a, { publicKey, origin: "https://other.example" }, t));
});
test("refresh renews a valid account and enforces server extensions", async () => {
  const { call, login, db } = fixture(),
    a = await login();
  db.exec("UPDATE accounts SET trial_end=trial_end+86400");
  const b = await (await call("refresh", a, t + 30 * DAY)).json();
  assert.equal(b.end, t + 31 * DAY);
  assert(ok({ ...a, ...b }, t + 30 * DAY));
  db.exec("UPDATE accounts SET blocked=1");
  assert.equal((await call("refresh", a)).status, 401);
});
test("revoke is scoped to the owner and logout closes a device", async () => {
  const { call, login } = fixture(),
    a = await login();
  await call("revoke", a, t, "user_B");
  assert.equal((await call("refresh", a)).status, 200);
  await call("revoke", a);
  assert.equal((await call("refresh", a)).status, 401);
  const b = await login();
  await call("logout", b);
  assert.equal((await call("refresh", b)).status, 401);
});
test("anonymous requests and expired sessions denied", async () => {
  const { call, login } = fixture();
  assert.equal((await call("code", {}, t, null)).status, 401);
  assert.equal(
    (await call("refresh", await login(), t + 90 * DAY)).status,
    401,
  );
});
test("Lite and export remain available, generation requires Pro, deny unknown operations", () => {
  for (const m of [
    "send",
    "remake",
    "plan",
    "create",
    "ask",
    "draw",
    "unknown",
  ]) {
    assert(!allowed(false, m, false));
    assert(allowed(true, m, false));
    assert(allowed(false, m, true));
  }
  for (const m of ["open", "games", "saveAs", "export", "files", "stop"])
    assert(allowed(false, m, false));
});
test("database deletion cascades", async () => {
  const { db, login, issue } = fixture();
  await login();
  await issue();
  db.exec("DELETE FROM accounts");
  for (const n of ["devices", "grants"])
    assert.equal(db.prepare("SELECT count(*) n FROM " + n).get().n, 0);
});

test("admin access follows only the verified primary address and restores the original trial on removal", async (ctx) => {
  const { env, login, call } = fixture();
  env.ADMIN_EMAIL = "owner@example.com";
  const address = {
    id: "primary",
    email_address: "OWNER@example.com",
    verification: { status: "verified" },
  };
  const profile = {
    id: "user_A",
    primary_email_address_id: "primary",
    email_addresses: [address],
  };
  ctx.mock.method(globalThis, "fetch", async () => Response.json(profile));
  const after = t + 60 * DAY;
  const s = await login(after);
  assert.ok(ok(s, after));
  assert.equal(s.end, 253402300799);
  assert.equal(ok(s, after + 7 * DAY), false);
  const renew = async () =>
    (await call("refresh", { ...s, admin: true }, after)).json();
  assert.ok((await renew()).license);
  address.verification.status = "unverified";
  assert.equal((await renew()).license, null);
  address.verification.status = "verified";
  profile.primary_email_address_id = "other";
  assert.equal((await renew()).license, null);
  profile.primary_email_address_id = "primary";
  address.email_address = "owner+alias@example.com";
  assert.equal((await renew()).end, t + 30 * DAY);
  profile.banned = true;
  assert.equal((await call("refresh", s, after)).status, 401);
});
test("browser pairing exchanges a private verifier once", async () => {
  const { call } = fixture(),
    token = "ac".repeat(32),
    device = randomUUID();
  const challenge = Buffer.from(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)),
  ).toString("hex");
  assert.equal((await call("pair", { challenge: "short" })).status, 400);
  assert.equal((await call("pair", { challenge })).status, 200);
  assert.equal(
    (await call("exchange", { device, token: challenge })).status,
    401,
  );
  assert.equal((await call("exchange", { device, token })).status, 200);
  assert.equal((await call("exchange", { device, token })).status, 401);
});
test("owner directory, extensions, pause, resume and revocation are gated", async (ctx) => {
  const { call, login } = fixture(),
    id = "user_A";
  const admin = (action, target = id) =>
    call("admin", { id: target, action }, t, "user_owner");
  const person = { id, created_at: t * 1000, email_addresses: [] };
  ctx.mock.method(globalThis, "fetch", async (url) =>
    Response.json(url.includes("?") ? [person] : person),
  );
  const a = await login();
  assert.equal(
    (await call("admin", { admin: true, action: "list" })).status,
    403,
  );
  assert.equal(
    (await call("admin", { admin: true, action: "pause", id })).status,
    403,
  );
  assert.equal((await admin("pause", "user_owner")).status, 400);
  assert.equal((await (await admin("list")).json()).rows[0].macs, 1);
  await admin("extend7");
  await admin("extend30");
  assert.equal((await (await call("access")).json()).end, t + 67 * DAY);
  await admin("pause");
  assert.equal((await call("refresh", a)).status, 401);
  assert.equal((await call("code")).status, 403);
  await admin("resume");
  const b = await login();
  assert.ok(ok(b));
  await admin("disconnect");
  assert.equal((await call("refresh", b)).status, 401);
});
