import fs from "node:fs";
import { createHash } from "node:crypto";
export function feed(edition, version, tag, file, notes) {
  if (
    !["lite", "pro"].includes(edition) ||
    !/^\d+\.\d+\.\d+$/.test(version) ||
    !/^beta-[\w.-]+$/.test(tag)
  )
    throw Error("Invalid release");
  const hash = createHash("sha256").update(fs.readFileSync(file)).digest("hex");
  return {
    currentRelease: version,
    releases: [
      {
        version,
        updateTo: {
          version,
          url:
            "https://github.com/graczeg-dev/worldsmith-desktop/releases/download/" +
            tag +
            "/" +
            edition +
            ".zip",
          notes,
          pub_date: new Date().toISOString(),
          sha256: hash,
          size: fs.statSync(file).size,
        },
      },
    ],
  };
}
