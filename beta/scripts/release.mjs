import fs from "node:fs";
import path from "node:path";
import { execFileSync as run } from "node:child_process";
import { sign } from "@electron/osx-sign";
import { notarize } from "@electron/notarize";
import { feed } from "./feed.mjs";
const {
  APPLE_IDENTITY: identity,
  APPLE_API_KEY: appleApiKey,
  APPLE_KEY_ID: appleApiKeyId,
  APPLE_ISSUER: appleApiIssuer,
  NOTES: notes,
  RELEASE_TAG: tag,
} = process.env;
if (
  !identity?.startsWith("Developer ID Application:") ||
  !appleApiKey ||
  !appleApiKeyId ||
  !appleApiIssuer ||
  !notes ||
  !tag
)
  throw Error("Missing Apple credentials or release information");
const out = path.resolve("artifacts");
fs.mkdirSync(out, { recursive: true });
for (const [edition, name] of [
  ["lite", "Worldsmith Lite"],
  ["pro", "Worldsmith"],
]) {
  const app = path.resolve("app/dist", name + "-darwin-arm64", name + ".app");
  const read = (key) =>
    run("plutil", ["-extract", key, "raw", app + "/Contents/Info.plist"], {
      encoding: "utf8",
    }).trim();
  const version = read("CFBundleShortVersionString");
  if (
    !JSON.parse(
      fs.readFileSync(app + "/Contents/Resources/app/main/beta/beta.json"),
    ).updates
  )
    throw Error("Updater disabled");
  if (
    read("CFBundleIdentifier") !==
    (edition === "lite" ? "app.worldsmith.lite" : "app.worldsmith.studio")
  )
    throw Error("Unexpected bundle identifier");
  await sign({
    app,
    identity,
    platform: "darwin",
    type: "distribution",
    optionsForFile: () => ({ hardenedRuntime: true }),
  });
  run("codesign", ["--verify", "--deep", "--strict", app]);
  await notarize({ appPath: app, appleApiKey, appleApiKeyId, appleApiIssuer });
  run("xcrun", ["stapler", "validate", app]);
  run("spctl", ["-a", "-t", "exec", app]);
  const zip = path.join(out, edition + ".zip");
  run("ditto", ["-c", "-k", "--sequesterRsrc", "--keepParent", app, zip]);
  fs.writeFileSync(
    path.join(out, edition + ".json"),
    JSON.stringify(feed(edition, version, tag, zip, notes), null, 2),
  );
  const dmg = path.join(out, name.replace(" ", "-") + ".dmg");
  const stage = fs.mkdtempSync(path.resolve("installer-"));
  run("ditto", [app, path.join(stage, name + ".app")]);
  fs.symlinkSync("/Applications", path.join(stage, "Applications"));
  run("hdiutil", [
    "create",
    "-volname",
    name,
    "-srcfolder",
    stage,
    "-format",
    "UDZO",
    dmg,
  ]);
  run("codesign", ["--timestamp", "--sign", identity, dmg]);
  run("xcrun", [
    "notarytool",
    "submit",
    dmg,
    "--key",
    appleApiKey,
    "--key-id",
    appleApiKeyId,
    "--issuer",
    appleApiIssuer,
    "--wait",
  ]);
  run("xcrun", ["stapler", "staple", dmg]);
  run("xcrun", ["stapler", "validate", dmg]);
}
