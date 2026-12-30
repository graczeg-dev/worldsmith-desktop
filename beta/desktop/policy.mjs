import { verify } from "node:crypto";
export function valid(s, config, now = Math.floor(Date.now() / 1000)) {
  try {
    const [head, data, sig, ...rest] = s.license.split(".");
    if (
      rest.length ||
      !sig ||
      !verify(
        null,
        Buffer.from(head + "." + data),
        config.publicKey,
        Buffer.from(sig, "base64url"),
      )
    )
      return false;
    const decode = (x) => JSON.parse(Buffer.from(x, "base64url"));
    const p = decode(data);
    return (
      decode(head).alg === "EdDSA" &&
      p.iss === config.origin &&
      p.aud === "lumnos-pro" &&
      p.device === s.device &&
      p.end === s.end &&
      [p.exp, p.end, p.iat].every(Number.isSafeInteger) &&
      p.iat <= now + 60 &&
      now >= s.last - 60 &&
      p.exp > now &&
      p.exp <= p.end &&
      p.exp <= p.iat + 604800
    );
  } catch {
    return false;
  }
}
export function allowed(lite, method, access) {
  return (
    lite ||
    access ||
    new Set([
      "status",
      "kinds",
      "games",
      "open",
      "files",
      "read",
      "vision",
      "versions",
      "formats",
      "export",
      "saveAs",
      "mute",
      "reveal",
      "browser",
      "stop",
      "undraw",
      "unplan",
      "unask",
      "pauseSetup",
      "setup",
      "step",
    ]).has(method)
  );
}
