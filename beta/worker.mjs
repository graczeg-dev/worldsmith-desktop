import { createRemoteJWKSet, jwtVerify, SignJWT, importPKCS8 } from "jose";
import { page } from "./web.mjs";
const DAY = 86400;
const json = (x, status = 200) =>
  Response.json(x, { status, headers: { "Cache-Control": "no-store" } });
const deny = () => json({ error: "Please sign in again." }, 401);
const digest = async (x) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(x)),
    ),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");
const random = () =>
  crypto.randomUUID().replaceAll("-", "") +
  crypto.randomUUID().replaceAll("-", "");
let keys, issuer;
function isAdmin(profile, env) {
  return (
    !!env.ADMIN_EMAIL &&
    !profile.banned &&
    !profile.locked &&
    profile.email_addresses?.some(
      (a) =>
        a.id === profile.primary_email_address_id &&
        a.verification?.status === "verified" &&
        a.email_address?.toLowerCase() === env.ADMIN_EMAIL.toLowerCase(),
    ) === true
  );
}
async function identity(req, e) {
  const token = req.headers.get("Authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if (!token || req.headers.get("Origin") !== new URL(req.url).origin) return;
  if (issuer !== e.CLERK_ISSUER) {
    issuer = e.CLERK_ISSUER;
    keys = createRemoteJWKSet(new URL(issuer + "/.well-known/jwks.json"));
  }
  const { payload: p } = await jwtVerify(token, keys, {
    issuer,
    algorithms: ["RS256"],
    requiredClaims: ["exp", "sub", "iat", "sid", "azp"],
  });
  if (
    p.azp !== new URL(req.url).origin ||
    p.sts === "pending" ||
    !/^user_[a-zA-Z0-9]+$/.test(p.sub)
  )
    return;
  const r = await fetch("https://api.clerk.com/v1/users/" + p.sub, {
    headers: { Authorization: "Bearer " + e.CLERK_SECRET },
  });
  if (!r.ok) return;
  const u = await r.json();
  if (
    u.banned ||
    u.locked ||
    !u.email_addresses?.some(
      (a) =>
        a.id === u.primary_email_address_id &&
        a.verification.status === "verified",
    )
  )
    return;
  return {
    id: p.sub,
    admin: isAdmin(u, e),
    joined: Math.floor(u.created_at / 1000),
  };
}
export async function route(
  req,
  e,
  auth = identity,
  now = Math.floor(Date.now() / 1000),
) {
  const { pathname: path, origin } = new URL(req.url);
  if (path === "/health")
    return json({
      configured: !!(
        e.DB &&
        e.CLERK_PK &&
        e.CLERK_SECRET &&
        e.CLERK_ISSUER &&
        e.LICENSE_PRIVATE
      ),
    });
  if (
    !e.DB ||
    !e.CLERK_PK ||
    !e.CLERK_SECRET ||
    !e.CLERK_ISSUER ||
    !e.LICENSE_PRIVATE
  )
    return json({ error: "Beta setup pending" }, 503);
  if (req.method === "GET" && ["/", "/account"].includes(path)) return page(e);
  if (
    req.method !== "POST" ||
    !req.headers.get("Content-Type")?.startsWith("application/json")
  )
    return json({}, 404);
  if (req.headers.has("Origin") && req.headers.get("Origin") !== origin)
    return deny();
  if (
    e.LIMIT &&
    !(
      await e.LIMIT.limit({
        key: req.headers.get("CF-Connecting-IP") || "local",
      })
    ).success
  )
    return json({}, 429);
  if (Number(req.headers.get("Content-Length") || 0) > 2048)
    return json({}, 413);
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return json({}, 400);
  const q = (sql, ...args) => e.DB.prepare(sql).bind(...args);
  if (
    [
      "/admin",
      "/pair",
      "/access",
      "/code",
      "/devices",
      "/revoke",
      "/delete",
    ].includes(path)
  ) {
    const u = await auth(req, e).catch(() => null);
    if (!u || !Number.isSafeInteger(u.joined) || u.joined > now) return deny();
    const lookup = async (id) =>
      q(
        "SELECT trial_end,blocked,(SELECT COUNT(*) FROM devices WHERE owner=accounts.id AND expires>?) AS macs FROM accounts WHERE id=?",
        now,
        id,
      ).first();
    if (path === "/access") {
      const row = await lookup(u.id);
      return json({
        admin: u.admin === true,
        end: row?.trial_end ?? u.joined + 30 * DAY,
        blocked: !!row?.blocked,
      });
    }
    if (path === "/admin") {
      if (u.admin !== true) return json({}, 403);
      const clerk = async (suffix) => {
        const r = await fetch("https://api.clerk.com/v1/users" + suffix, {
          headers: { Authorization: "Bearer " + e.CLERK_SECRET },
        });
        if (!r.ok) throw Error("Directory unavailable");
        return r.json();
      };
      if (b.action === "list") {
        const offset =
          Number.isSafeInteger(b.offset) && b.offset >= 0 ? b.offset : 0;
        const search = new URLSearchParams({
          limit: "11",
          offset: String(offset),
          order_by: "-created_at",
        });
        if (typeof b.query === "string" && b.query.trim())
          search.set("query", b.query.trim().slice(0, 200));
        const users = await clerk("?" + search);
        const rows = await Promise.all(
          users.slice(0, 10).map(async (person) => {
            const row = await lookup(person.id);
            return {
              id: person.id,
              email:
                person.email_addresses.find(
                  (a) => a.id === person.primary_email_address_id,
                )?.email_address ?? person.id,
              owner: person.id === u.id || isAdmin(person, e),
              blocked: !!row?.blocked,
              macs: row?.macs ?? 0,
              end:
                row?.trial_end ??
                Math.floor(person.created_at / 1000) + 30 * DAY,
            };
          }),
        );
        const totals = await q(
          "SELECT (SELECT COUNT(*) FROM devices WHERE expires>?) AS macs,(SELECT COUNT(*) FROM accounts WHERE blocked=1) AS paused",
          now,
        ).first();
        return json({ rows, more: users.length > 10, ...totals });
      }
      if (
        !["extend7", "extend30", "pause", "resume", "disconnect"].includes(
          b.action,
        ) ||
        typeof b.id !== "string" ||
        !/^user_[a-zA-Z0-9]+$/.test(b.id) ||
        b.id === u.id
      )
        return json({}, 400);
      const target = await clerk("/" + b.id);
      if (target.id !== b.id || isAdmin(target, e)) return json({}, 403);
      const joined = Math.floor(target.created_at / 1000);
      const ops = [
        q(
          "INSERT OR IGNORE INTO accounts(id,joined,trial_end) VALUES(?,?,?)",
          b.id,
          joined,
          joined + 30 * DAY,
        ),
      ];
      if (b.action.startsWith("extend"))
        ops.push(
          q(
            "UPDATE accounts SET trial_end=max(trial_end,?)+? WHERE id=?",
            now,
            (b.action === "extend7" ? 7 : 30) * DAY,
            b.id,
          ),
        );
      if (["pause", "resume"].includes(b.action))
        ops.push(
          q(
            "UPDATE accounts SET blocked=? WHERE id=?",
            Number(b.action === "pause"),
            b.id,
          ),
        );
      if (["pause", "disconnect"].includes(b.action))
        ops.push(
          q("DELETE FROM grants WHERE owner=?", b.id),
          q("DELETE FROM devices WHERE owner=?", b.id),
        );
      await e.DB.batch(ops);
      return json({ ok: true });
    }
    if (path === "/delete") {
      if (b.confirm !== "DELETE") return json({}, 400);
      const r = await fetch("https://api.clerk.com/v1/users/" + u.id, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + e.CLERK_SECRET },
      });
      if (!r.ok) return json({}, 502);
      await q("DELETE FROM accounts WHERE id=?", u.id).run();
      return json({ deleted: true });
    }
    if (path === "/devices")
      return json(
        (
          await q(
            "SELECT device,seen FROM devices WHERE owner=? AND expires>? ORDER BY seen DESC",
            u.id,
            now,
          ).all()
        ).results,
      );
    if (path === "/revoke") {
      await q(
        "DELETE FROM devices WHERE owner=? AND device=?",
        u.id,
        b.device,
      ).run();
      return json({ ok: true });
    }
    if ((await lookup(u.id))?.blocked) return json({}, 403);
    if (
      path === "/pair" &&
      (typeof b.challenge !== "string" || !/^[a-f0-9]{64}$/.test(b.challenge))
    )
      return json({}, 400);
    const code = random();
    await e.DB.batch([
      q(
        "INSERT OR IGNORE INTO accounts(id,joined,trial_end) VALUES(?,?,?)",
        u.id,
        u.joined,
        u.joined + 30 * DAY,
      ),
      q("DELETE FROM grants WHERE owner=?", u.id),
      q(
        "INSERT INTO grants VALUES(?,?,?)",
        path === "/pair" ? b.challenge : await digest(code),
        u.id,
        now + 180,
      ),
    ]);
    return json(path === "/pair" ? { ok: true } : { code });
  }
  if (!["/exchange", "/refresh", "/logout"].includes(path))
    return json({}, 404);
  if (
    !/^[a-f0-9]{64}$/.test(b.token) ||
    !/^([a-f0-9]{8}-[a-f0-9-]{27})$/.test(b.device)
  )
    return deny();
  const key = await digest(b.token);
  if (path === "/logout") {
    await q(
      "DELETE FROM devices WHERE hash=? AND device=?",
      key,
      b.device,
    ).run();
    return json({ ok: true });
  }
  let token = b.token;
  if (path === "/exchange") {
    const grant = await q(
      "DELETE FROM grants WHERE hash=? AND expires>? RETURNING owner",
      key,
      now,
    ).first();
    if (!grant) return deny();
    token = random();
    await q(
      "INSERT OR REPLACE INTO devices VALUES(?,?,?,?,?)",
      await digest(token),
      grant.owner,
      b.device,
      now,
      now + 90 * DAY,
    ).run();
  }
  const hash = await digest(token);
  const user = await q(
    "SELECT a.* FROM accounts a JOIN devices d ON d.owner=a.id WHERE d.hash=? AND d.device=? AND d.expires>?",
    hash,
    b.device,
    now,
  ).first();
  if (!user || user.blocked) return deny();
  // Re-check external deletion or suspension on renewal. Network outages leave existing offline tickets intact.
  let admin = false;
  if ((path === "/refresh" && auth === identity) || e.ADMIN_EMAIL) {
    const check = await fetch("https://api.clerk.com/v1/users/" + user.id, {
      headers: { Authorization: "Bearer " + e.CLERK_SECRET },
    });
    if (check.status === 404) {
      await q("DELETE FROM accounts WHERE id=?", user.id).run();
      return deny();
    }
    if (!check.ok) return json({}, 503);
    const profile = await check.json();
    if (profile.id !== user.id) return deny();
    admin = isAdmin(profile, e);
    if (profile.locked || profile.banned) {
      await q("DELETE FROM devices WHERE owner=?", user.id).run();
      return deny();
    }
  }
  await q(
    "UPDATE devices SET seen=?,expires=? WHERE hash=?",
    now,
    now + 90 * DAY,
    hash,
  ).run();
  // Preserve the original trial in D1 so removing the role restores its deadline.
  const end = admin ? 253402300799 : user.trial_end;
  const exp = Math.min(now + 7 * DAY, end);
  const license =
    exp <= now
      ? null
      : await new SignJWT({ device: b.device, end, admin })
          .setIssuer(origin)
          .setAudience("lumnos-pro")
          .setSubject(user.id)
          .setIssuedAt(now)
          .setExpirationTime(exp)
          .setProtectedHeader({ alg: "EdDSA" })
          .sign(await importPKCS8(e.LICENSE_PRIVATE, "EdDSA"));
  return json({ token, license, end });
}
export default {
  async fetch(req, e) {
    try {
      return await route(req, e);
    } catch {
      return json({ error: "Service unavailable" }, 503);
    }
  },
  async scheduled(_, e) {
    const t = Math.floor(Date.now() / 1000);
    await e.DB.batch(
      ["devices", "grants"].map((n) =>
        e.DB.prepare("DELETE FROM " + n + " WHERE expires<=?").bind(t),
      ),
    );
  },
};
