import { SignJWT, importPKCS8 } from "jose";
export const countries =
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(
    " ",
  );
export const fields = {
  state:
    "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(
      " ",
    ),
  model: [
    "MacBook Air",
    "MacBook Pro",
    "Mac mini",
    "Mac Studio",
    "iMac",
    "Mac Pro",
    "Other",
  ],
  processor: ["M1", "M2", "M3", "M4", "M5", "M6", "Intel", "Other"],
  ram: [
    "8",
    "12",
    "16",
    "18",
    "24",
    "32",
    "36",
    "48",
    "64",
    "96",
    "128",
    "192",
    "256",
    "512",
    "Other",
  ],
  macOS: ["26", "27", "28", "Earlier than 26", "Other"],
  experience: ["First game", "Hobbyist", "Student", "Professional"],
};
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const error = (message, status = 400) => json({ error: message }, status);
export function open(e) {
  return !!(
    e.CLERK_PK?.startsWith("pk_live_") &&
    e.AGREEMENT_URL?.startsWith("https://") &&
    e.PRIVACY_URL?.startsWith("https://") &&
    e.TERMS_VERSION
  );
}
export const us = (req) => req.cf?.country === "US";
export const routes = [
  "/apply",
  "/waitlist",
  "/leave",
  "/report",
  "/review",
  "/ticket",
  "/redeem",
];
export async function handle({ path, u, b, e, now, q, req, digest, random }) {
  const id = u.id,
    email = u.email;
  const log = (action, target = id) =>
    q(
      "INSERT INTO events(actor,action,target,created) VALUES(?,?,?,?)",
      id,
      action,
      target,
      now,
    );
  const mail = (kind, owner = id) =>
    q(
      "INSERT OR IGNORE INTO outbox(owner,kind,created) VALUES(?,?,?)",
      owner,
      kind,
      now,
    );
  const batch = (ops) => e.DB.batch(ops);
  const rows = async (sql, ...args) => (await q(sql, ...args).all()).results;
  const text = (x, n) =>
    typeof x === "string" && x.trim().length > 0 && x.length <= n;
  if (path === "/leave") {
    await batch([
      q("DELETE FROM waitlist WHERE owner=?", id),
      q("DELETE FROM outbox WHERE owner=? AND kind LIKE 'waitlist%'", id),
    ]);
    return json({ ok: true });
  }
  if (path === "/apply" || path === "/waitlist") {
    if (path === "/apply" && !us(req))
      return error(
        "US connections only. Join the international waitlist.",
        403,
      );
    if (!open(e)) return error("Enrollment is not open yet.", 403);
    if (!email || b.version !== e.TERMS_VERSION)
      return error("Refresh and review the current terms.");
    if (path === "/waitlist") {
      if (
        !countries.includes(b.country) ||
        b.country === "US" ||
        typeof b.marketing !== "boolean"
      )
        return error("Select a country outside the US.");
      const r = await q(
        "INSERT OR IGNORE INTO waitlist VALUES(?,?,?,?,?)",
        id,
        email,
        b.country,
        +b.marketing,
        now,
      ).run();
      if (!r.meta.changes) return error("Already registered.", 409);
      await mail("waitlist-confirmed").run();
      return json({ ok: true });
    }
    if (
      b.country !== "US" ||
      b.age !== true ||
      b.resident !== true ||
      b.accept !== true ||
      !text(b.name, 120) ||
      !text(b.reason, 600) ||
      !text(b.project, 600) ||
      Object.entries(fields).some(([k, v]) => !v.includes(b[k]))
    )
      return error("Complete every application field.");
    const details = Object.fromEntries(
      [
        "name",
        "country",
        "reason",
        "project",
        "age",
        "resident",
        "accept",
        ...Object.keys(fields),
      ].map((k) => [k, b[k]]),
    );
    const r = await q(
      "INSERT OR IGNORE INTO applications(owner,email,details,created,agreement) VALUES(?,?,?,?,?)",
      id,
      email,
      JSON.stringify(details),
      now,
      e.TERMS_VERSION,
    ).run();
    if (!r.meta.changes) return error("Already applied.", 409);
    await mail("received").run();
    return json({ ok: true });
  }
  if (path === "/report") {
    if (
      !["Bug", "Feedback", "Support"].includes(b.kind) ||
      !text(b.message, 1200) ||
      !email
    )
      return error("Check your message.");
    await q(
      "INSERT INTO reports(owner,email,kind,message,created) VALUES(?,?,?,?,?)",
      id,
      email,
      b.kind,
      b.message,
      now,
    ).run();
    return json({ ok: true });
  }
  if (path === "/review") {
    if (!u.admin || !u.mfa)
      return error("Two-factor verification required.", 403);
    const count = await q(
      "SELECT count(*) n FROM applications WHERE status='approved'",
    ).first();
    const tables = {
      applications: "applications",
      waitlist: "waitlist",
      reports: "reports",
      events: "events",
      releases: "releases",
    };
    if (Object.hasOwn(tables, b.view)) {
      const offset =
        Number.isSafeInteger(b.offset) && b.offset >= 0 ? b.offset : 0;
      const filter =
        b.view === "applications"
          ? "status"
          : b.view === "waitlist"
            ? "country"
            : b.view === "events"
              ? "action"
              : "";
      const clause =
        filter && text(b.filter, 40) ? " WHERE " + filter + "=?" : "";
      const list = await rows(
        "SELECT * FROM " +
          tables[b.view] +
          clause +
          " ORDER BY created DESC LIMIT 51 OFFSET ?",
        ...(clause ? [b.filter] : []),
        offset,
      );
      return json({
        approved: count.n,
        rows: list.slice(0, 50),
        more: list.length > 50,
      });
    }
    if (b.action === "disable") {
      await batch([
        q("UPDATE releases SET enabled=0"),
        q("DELETE FROM tickets"),
        log("disable-all"),
      ]);
      return json({ ok: true });
    }
    if (!text(b.id, 100) || b.id === id) return error("Invalid member.");
    const a = await q("SELECT * FROM applications WHERE owner=?", b.id).first();
    if (!a) return error("No application.", 404);
    const ops = [log(b.action, b.id)];
    if (["approved", "rejected", "waitlisted", "pending"].includes(b.action)) {
      if (b.action === "approved" && a.status !== "approved" && count.n >= 100)
        return error("All 100 places are filled.", 409);
      ops.push(
        q("UPDATE applications SET status=? WHERE owner=?", b.action, b.id),
        mail(b.action, b.id),
      );
    } else if (
      b.action === "note" &&
      typeof b.note === "string" &&
      b.note.length <= 800
    )
      ops.push(
        q("UPDATE applications SET notes=? WHERE owner=?", b.note, b.id),
      );
    else if (["lite", "pro", "trial"].includes(b.action))
      ops.push(
        q("UPDATE applications SET plan=? WHERE owner=?", b.action, b.id),
      );
    else if (b.action === "invite" && a.status === "approved")
      ops.push(mail("invite", b.id));
    else return error("Invalid action.");
    if (!["note", "invite", "approved"].includes(b.action))
      for (const table of ["grants", "devices", "tickets"])
        ops.push(q("DELETE FROM " + table + " WHERE owner=?", b.id));
    await batch(ops);
    return json({ ok: true });
  }
  if (!us(req) || !e.INSTALLERS)
    return error("Private US downloads are not available.", 403);
  const release = u.admin === true && u.mfa
    ? await q("SELECT * FROM releases WHERE enabled=1 AND edition=?", b.edition).first()
    : await q(
    "SELECT r.* FROM releases r JOIN applications a ON a.owner=? LEFT JOIN accounts c ON c.id=a.owner WHERE a.status='approved' AND coalesce(c.blocked,0)=0 AND r.enabled=1 AND r.edition=? AND (r.edition='lite' OR a.plan='pro' OR (a.plan='trial' AND (a.activated IS NULL OR c.trial_end>?)))",
    id,
    b.edition,
    now,
  ).first();
  if (!release) return error("No eligible release.", 403);
  if (path === "/ticket") {
    if (
      (
        await q(
          "SELECT count(*) n FROM events WHERE actor=? AND action='ticket' AND created>?",
          id,
          now - 3600,
        ).first()
      ).n >= 6
    )
      return error("Try again later.", 429);
    const token = await new SignJWT({ nonce: random(), sha: release.sha })
      .setSubject(id)
      .setAudience("download")
      .setExpirationTime(now + 120)
      .setProtectedHeader({ alg: "EdDSA" })
      .sign(await importPKCS8(e.LICENSE_PRIVATE, "EdDSA"));
    await batch([
      q(
        "INSERT INTO tickets VALUES(?,?,?,?,?)",
        await digest(token),
        id,
        b.edition,
        release.sha,
        now + 120,
      ),
      log("ticket", release.sha),
    ]);
    return json({ token });
  }
  if (
    !text(b.token, 1200) ||
    !(await q(
      "DELETE FROM tickets WHERE hash=? AND owner=? AND edition=? AND sha=? AND expires>? RETURNING owner",
      await digest(b.token),
      id,
      b.edition,
      release.sha,
      now,
    ).first())
  )
    return error("Expired ticket.", 403);
  const file = await e.INSTALLERS.get(release.object_key);
  if (!file || file.size !== release.bytes)
    return error("Release unavailable.", 503);
  await log("download", release.sha).run();
  return new Response(file.body, {
    headers: {
      "Content-Disposition":
        'attachment; filename="Lumnos-' + release.edition + '.dmg"',
      "Cache-Control": "private,no-store",
      "Content-Type": "application/octet-stream",
      "Content-Length": String(file.size),
    },
  });
}
