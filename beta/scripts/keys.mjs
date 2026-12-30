import { generateKeyPairSync } from "node:crypto";
import { writeFileSync, mkdirSync } from "node:fs";
const env = process.argv[2];
if (!["staging", "production"].includes(env))
  throw Error("Specify staging or production");
mkdirSync(".keys", { recursive: true, mode: 0o700 });
const { privateKey, publicKey } = generateKeyPairSync("ed25519");
for (const [key, type] of [
  [privateKey, "pkcs8"],
  [publicKey, "spki"],
])
  writeFileSync(
    ".keys/" + env + "." + type + ".pem",
    key.export({ type, format: "pem" }),
    { mode: 0o600, flag: "wx" },
  );
