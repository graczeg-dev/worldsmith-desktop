import {
  app,
  autoUpdater,
  BrowserWindow,
  ipcMain,
  safeStorage,
  shell,
} from "electron";
import fs from "node:fs";
import path from "node:path";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { valid, allowed } from "./policy.mjs";
const dir = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(dir, "beta.json")));
const now = () => Math.floor(Date.now() / 1000);
let session, accountWindow, file, lite, task, canRestart;
let info = "",
  update = "Checking for updates…",
  checking = false,
  downloaded = false,
  check;
function save(next) {
  if (!safeStorage.isEncryptionAvailable())
    throw Error("Unlock your Mac keychain first.");
  const temp = file + "." + randomUUID();
  fs.writeFileSync(temp, safeStorage.encryptString(JSON.stringify(next)), {
    mode: 0o600,
  });
  fs.renameSync(temp, file);
  session = next;
}
function reset() {
  fs.rmSync(file, { force: true });
  session = { device: randomUUID(), last: now() };
}
async function api(endpoint, data) {
  const r = await fetch(config.origin + "/" + endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (r.status === 401) return null;
  if (!r.ok) throw Error("Could not reach the account service.");
  return r.json();
}
function state() {
  return {
    signed: !!session.token,
    complimentary: session.end === 253402300798 && valid(session, config),
    admin: session.end === 253402300799 && valid(session, config),
    device: session.device.slice(0, 8),
    days: valid(session, config) ? Math.ceil((session.end - now()) / 86400) : 0,
    expired: session.end <= now(),
    info,
    update,
    downloaded,
    lite,
  };
}
function publish() {
  if (accountWindow && !accountWindow.isDestroyed())
    accountWindow.webContents.send("account-state", state());
}
let pending;
async function pair() {
  const secret = randomBytes(32).toString("hex");
  const challenge = createHash("sha256").update(secret).digest("hex");
  pending = secret;
  info = "Approve " + challenge.slice(0, 8).toUpperCase() + " in your browser.";
  publish();
  await shell.openExternal(config.origin + "/account#pair=" + challenge);
  const until = Date.now() + 180000;
  const poll = async () => {
    if (pending !== secret || session.token) return;
    if (Date.now() > until) {
      pending = null;
      info = "Sign-in timed out. Try again.";
      publish();
      return;
    }
    try {
      const data = await api("exchange", {
        device: session.device,
        token: secret,
      });
      if (pending !== secret || session.token) return;
      if (data) {
        pending = null;
        const next = { ...data, device: session.device, last: now() };
        if (
          !next.token ||
          !Number.isSafeInteger(next.end) ||
          (next.license && !valid(next, config))
        )
          throw Error();
        save(next);
        info = "Connected. You can close this window.";
        publish();
        accountWindow?.focus();
        return;
      }
    } catch {
      if (!pending) {
        info = "Could not save access. Check your keychain.";
        publish();
        return;
      }
    }
    if (pending === secret) setTimeout(poll, 3000).unref();
  };
  setTimeout(poll, 2500).unref();
}
async function action(name, value) {
  if (name === "state") return state();
  if (name === "browser") {
    if (session.token) await shell.openExternal(config.origin + "/account");
    else await pair();
    return state();
  }
  if (name === "check") {
    check?.();
    return state();
  }
  if (name === "install" && downloaded) {
    if (canRestart()) autoUpdater.quitAndInstall();
    else info = "Finish your current work before restarting.";
    return state();
  }
  if (name === "logout" || name === "exchange") pending = null;
  if (task) {
    if (name !== "logout") return task;
    await task;
    return action("logout");
  }
  task = (async () => {
    try {
      info = "";
      const { token, device } = session;
      if (name === "logout") {
        reset();
        if (token)
          try {
            await api("logout", { device, token });
          } catch {
            info =
              "Signed out locally. Revoke this Mac online to remove the server session.";
          }
      } else if (name === "exchange" || (name === "refresh" && token)) {
        if (name === "exchange" && !/^[0-9a-f]{64}$/.test(value)) {
          info = "Enter the complete code from your browser.";
          return state();
        }
        const data = await api(name, {
          device,
          token: name === "exchange" ? value : token,
        });
        if (!data) {
          if (name === "refresh") reset();
          info = "Please sign in with a new code.";
        } else {
          const next = { ...data, device, last: now() };
          if (
            !next.token ||
            !Number.isSafeInteger(next.end) ||
            (next.license && !valid(next, config))
          )
            throw Error();
          save(next);
        }
      }
    } catch {
      info =
        "Could not verify access. Check your network, clock and Mac keychain.";
    }
    return state();
  })();
  try {
    return await task;
  } finally {
    task = null;
    publish();
  }
}
function show() {
  if (accountWindow) {
    accountWindow.show();
    accountWindow.focus();
    return;
  }
  accountWindow = new BrowserWindow({
    width: 515,
    height: 660,
    resizable: false,
    title: "Lumnos Games",
    backgroundColor: "#ffffff",
    webPreferences: {
      preload: path.join(dir, "access.cjs"),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  accountWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  accountWindow.webContents.on("will-navigate", (e) => e.preventDefault());
  accountWindow.on("closed", () => {
    pending = null;
    accountWindow = null;
  });
  accountWindow.loadFile(path.join(dir, "access.html"));
}
export function gate(name) {
  if (!session || !allowed(lite, name, valid(session, config))) {
    show();
    throw Error(
      "Sign in to start or renew Pro access. Existing games remain available.",
    );
  }
}
export function accounts(isLite, ready) {
  lite = isLite;
  canRestart = ready;
  file = path.join(app.getPath("userData"), "lumnos-access.bin");
  try {
    session = JSON.parse(safeStorage.decryptString(fs.readFileSync(file)));
    if (!session.device) throw Error();
  } catch {
    session = { device: randomUUID(), last: now() };
  }
  ipcMain.handle("lumnos-account", (e, name, value) => {
    if (!accountWindow || e.senderFrame !== accountWindow.webContents.mainFrame)
      throw Error("Invalid window");
    return action(name, value);
  });
  const refresh = () => {
    if (session.token) action("refresh");
  };
  refresh();
  setInterval(refresh, 6 * 3600000).unref();
  setInterval(() => {
    if (session.token && valid(session, config) && now() > session.last + 300)
      try {
        save({ ...session, last: now() });
      } catch {}
    publish();
  }, 60000).unref();
  if (!session.token || (!lite && !valid(session, config)))
    app.once("browser-window-created", () => setImmediate(show));
  if (app.isPackaged && config.updates) {
    autoUpdater.on("error", () => {
      checking = false;
      update = "Update check failed. Try again later.";
      publish();
    });
    autoUpdater.on("update-not-available", () => {
      checking = false;
      update = "You have the latest version.";
      publish();
    });
    autoUpdater.on("update-available", () => {
      update = "Downloading update…";
      publish();
    });
    autoUpdater.on("update-downloaded", (_, notes) => {
      checking = false;
      downloaded = true;
      update = "Ready on restart. " + String(notes || "").slice(0, 300);
      publish();
      show();
    });
    autoUpdater.setFeedURL({
      url:
        "https://github.com/graczeg-dev/worldsmith-desktop/releases/latest/download/" +
        (lite ? "lite" : "pro") +
        ".json",
      serverType: "json",
    });
    check = () => {
      if (checking || downloaded) return;
      checking = true;
      update = "Checking for updates…";
      try {
        autoUpdater.checkForUpdates();
      } catch {
        checking = false;
        update = "Could not check for updates.";
      }
      publish();
    };
    setTimeout(check, 15000).unref();
    setInterval(check, 4 * 3600000).unref();
  } else update = "Updates disabled in development.";
  return {
    label: "Lumnos",
    submenu: [
      { label: "Account & trial", accelerator: "CmdOrCtrl+,", click: show },
      {
        label: "Check for updates…",
        click: () => {
          show();
          check?.();
        },
      },
    ],
  };
}
