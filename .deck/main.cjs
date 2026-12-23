// main.cjs — THE DESKTOP APP (12-15, Nathan: "the steam deck and steam user may be our most important demographic").
// The same built game (web/dist), in its own Chromium, with nothing between it and the controller: no Flatpak permission, no
// browser shortcut. Started from Steam, the Deck's controls arrive as an Xbox-style pad and gamepad.ts reads them as it always has.
// Everything is served from this machine (jbj://game/): no network is needed, saves keep their own place, and each new build
// is fetched from the site as it comes out (update.cjs).
const { app, BrowserWindow, Menu, ipcMain, net, protocol, session, shell } = require("electron");
const fs = require("node:fs"), path = require("node:path"), { pathToFileURL } = require("node:url");

const GAME = app.isPackaged ? path.join(process.resourcesPath, "game") : path.join(__dirname, "../web/dist");
const HOME = "jbj://game/", LIVE = process.env.JBJ_LIVE || "https://n8cox.github.io/jetbike-play/";
const windowed = process.argv.includes("--windowed"), steam = require("./steam.cjs");
const fromSteam = () => !!(process.env.SteamGameId || process.env.SteamOverlayGameId || process.env.SteamAppId || process.env.SteamClientLaunch);
/** opened by hand on a machine with Steam, and not in its library yet: offer to put it there (steam.cjs). JBJ_SETUP: a pretend home, for the check */
const TEST = process.env.JBJ_SETUP || "", HOMEDIR = TEST || app.getPath("home"), ME = TEST ? path.join(TEST, "Downloads/JetBikeJousting-x86_64.AppImage") : process.env.APPIMAGE;
const offer = () => { try { return !!ME && !fromSteam() && !!steam.steamDir(HOMEDIR) && !steam.added(HOMEDIR); } catch { return false; } };
// a pad press is not a "user gesture" to Chromium: without this a controller-only player would never hear the game
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
protocol.registerSchemesAsPrivileged([{ scheme: "jbj", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);

/** what the Deck (or PC) is offering, for the controls sheet: was this started by Steam, and which pads does Linux have? */
function padReport() {
  let pads = null;   // null: this system can't say
  if (process.platform === "linux") try {
    pads = fs.readFileSync("/proc/bus/input/devices", "utf8").split("\n\n").filter((b) => /^H: .*\bjs\d+/m.test(b)).map((b) => /^N: Name="(.*)"/m.exec(b)?.[1] ?? "unnamed");
  } catch { /* not readable here */ }
  return { steam: fromSteam(), deck: process.env.SteamDeck === "1", pads };
}

let win = null;
function open() {
  win = new BrowserWindow({ width: 1280, height: 800, useContentSize: true, fullscreen: !windowed, backgroundColor: "#120d0a", title: "JetBike Jousting", autoHideMenuBar: true, show: !process.env.JBJ_HIDDEN,
    icon: path.join(__dirname, "steam-art/icon.png"), webPreferences: { preload: path.join(__dirname, "preload.cjs") } });
  win.on("page-title-updated", (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith("https://")) void shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (url.startsWith(HOME)) return; e.preventDefault(); if (url.startsWith("https://")) void shell.openExternal(url); });
  win.webContents.on("before-input-event", (_e, k) => { if (k.type === "keyDown" && k.key === "F11") win.setFullScreen(!win.isFullScreen()); });
  win.on("closed", () => { win = null; });
  void win.loadURL(offer() ? "jbj://setup/" : HOME);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on("window-all-closed", () => app.quit());
  const setting = (e) => e.senderFrame?.url.startsWith("jbj://setup/"); let busy = false;
  ipcMain.handle("jbj:add", async (e) => {
    if (!setting(e) || busy) return { ok: false, why: "It is already running" }; busy = true;
    try { const art = path.join(__dirname, "steam-art"), r = await steam.setup({ home: HOMEDIR, app: ME, art, icon: path.join(__dirname, "steam-art/icon.png"), say: (t) => { if (!e.sender.isDestroyed()) e.sender.send("jbj:said", t); } }); return { ok: true, layout: r.layout, gameMode: steam.hasGameMode() }; }
    catch (x) { console.log("jbj: setup", x); return { ok: false, why: x instanceof steam.Fail ? x.message : `Something got in the way (${x.code ?? x.message})`, touched: !(x instanceof steam.Fail) }; } finally { busy = false; }
  });
  ipcMain.on("jbj:leave", (e, to) => { if (!setting(e)) return; if (to === "play") return void win?.loadURL(HOME); if (to !== "game" || !steam.gameMode()) steam.openSteam(); setTimeout(() => app.quit(), 1500); });
  const ours = (e) => e.senderFrame?.url.startsWith(HOME);
  ipcMain.handle("jbj:pads", (e) => (ours(e) ? padReport() : null));
  ipcMain.on("jbj:quit", (e) => { if (ours(e)) app.quit(); });
  void app.whenReady().then(() => {
    const game = require("./update.cjs")({ bundle: GAME, store: path.join(app.getPath("userData"), "builds"), live: LIVE, get: (u, o) => net.fetch(u, o), log: (m) => console.log("jbj:", m) });
    const look = () => void game.check(); look(); setInterval(look, 120000);
    protocol.handle("jbj", (req) => {
      const u = new URL(req.url), shell = u.host === "setup" && (u.pathname === "/" ? "setup.html" : /^\/steam\/[a-z]+\.(jpg|png)$/.test(u.pathname) ? u.pathname.replace("/steam/", "steam-art/") : null);
      if (shell) return new Response(fs.readFileSync(path.join(__dirname, shell)), { headers: { "content-type": shell.endsWith("html") ? "text/html; charset=utf-8" : shell.endsWith("png") ? "image/png" : "image/jpeg" } });
      const f = u.host === "game" || u.host === "setup" ? game.file(decodeURIComponent(u.pathname === "/" ? "/index.html" : u.pathname)) : null;
      if (!f) return new Response("not found", { status: 404 });
      return net.fetch(pathToFileURL(f).href);
    });
    const may = new Set(["fullscreen", "clipboard-sanitized-write", "media"]);   // media: the LINK screen's QR camera
    session.defaultSession.setPermissionRequestHandler((_w, p, ok) => ok(may.has(p)));
    if (process.platform !== "darwin") Menu.setApplicationMenu(null);
    open();
  });
}
