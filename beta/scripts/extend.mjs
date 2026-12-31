import { execFileSync } from "node:child_process";
const [env, id, days] = process.argv.slice(2);
if (
  !["staging", "production"].includes(env) ||
  !/^user_[a-zA-Z0-9]+$/.test(id) ||
  !/^([1-9]|[1-9][0-9])$/.test(days)
)
  throw Error("Usage: node scripts/extend.mjs staging|production user_ID 1-99");
execFileSync(
  "npx",
  [
    "--no-install",
    "wrangler",
    "d1",
    "execute",
    "lumnos-games-" + env,
    "--env",
    env === "production" ? env : "",
    "--remote",
    "--command",
    `UPDATE accounts SET trial_end=max(trial_end,unixepoch())+${Number(days) * 86400} WHERE id='${id}' RETURNING id,trial_end`,
  ],
  { stdio: "inherit" },
);
