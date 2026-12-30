import fs from "node:fs";
import path from "node:path";
import { createPublicKey } from "node:crypto";
const root = path.resolve(process.argv[2]),
  main = path.join(root, "main");
const { ORIGIN: origin, LICENSE_PUBLIC: publicKey } = process.env;
if (
  !origin ||
  !publicKey ||
  new URL(origin).origin !== origin ||
  !origin.startsWith("https://") ||
  !publicKey.includes("BEGIN PUBLIC KEY")
)
  throw Error("Supply Worker HTTPS origin and PEM public key");
if (createPublicKey(publicKey).asymmetricKeyType !== "ed25519")
  throw Error("Expected Ed25519 public key");
if (
  process.env.SIGNED_RELEASE === "yes" &&
  origin !== "https://lumnos-games-production.pixelforge877.workers.dev"
)
  throw Error("Check production origin");
const file = path.join(main, "main.js");
let src = fs.readFileSync(file, "utf8");
function replace(a, b) {
  if (!src.includes(a)) throw Error("Review changed upstream hook " + a);
  src = src.replace(a, b);
}
replace("await pass(name, a,", "gate(name); await pass(name, a,");
replace(
  "[{ role: 'appMenu' },",
  "[{ role: 'appMenu' },accounts(LITE,()=>!busy&&!dl&&!planning&&!painting&&!asking),",
);
replace(
  "setTimeout(() => app.exit(0), 60)",
  "setTimeout(() => app.quit(), 60)",
);
fs.cpSync(new URL("../desktop/", import.meta.url), path.join(main, "beta"), {
  recursive: true,
});
fs.writeFileSync(
  path.join(main, "beta/beta.json"),
  JSON.stringify({
    origin,
    publicKey,
    updates: process.env.SIGNED_RELEASE === "yes",
  }),
);
fs.writeFileSync(
  file,
  "import {gate,accounts} from './beta/account.mjs';\n" + src,
);
const edition = path.join(main, "edition.js");
let code = fs.readFileSync(edition, "utf8");
if (!code.includes("process.env.WS_EDITION ?"))
  throw Error("Review edition detection");
fs.writeFileSync(
  edition,
  "import {app as electronApp} from 'electron';\n" +
    code.replace(
      "process.env.WS_EDITION ?",
      "!electronApp.isPackaged && process.env.WS_EDITION ?",
    ),
);
