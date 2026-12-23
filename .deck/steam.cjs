// steam.cjs — THE GAME PUTS ITSELF IN STEAM (12-22, Nathan: "That sux and there is no way we can ship it that way. We need a real fix").
// Opened from the Deck's desktop, the app offers one button (setup.html). It: keeps a copy of itself in ~/Games · closes Steam, which
// rewrites its own files as it goes · adds the game to the library with its pictures · gives it Steam's own gamepad layout, so the
// sticks, triggers and buttons arrive · and goes back to Game Mode.
// Steam's files are the player's: each is read back byte for byte before it is touched, copied beside itself once (.before-jbj),
// and swapped in whole. If one isn't what we know, it is left alone and we say so. Nothing here needs a password.
const fs = require("node:fs"), path = require("node:path"), zlib = require("node:zlib"), { spawn, spawnSync } = require("node:child_process");
const NAME = "JetBike Jousting", FILE = "JetBikeJousting.AppImage", ID0 = 76561197960265728n;
class Fail extends Error {}

// ── Steam's binary list (shortcuts.vdf): 0 a table, 1 text, 2 a 32-bit number, 3 a float, 7 a 64-bit number, 8 the end of a table ──
function readList(b) {
  let i = 0;
  const text = () => { const e = b.indexOf(0, i); if (e < 0) throw new Fail("Steam's game list is cut short"); const s = b.subarray(i, e); i = e + 1; return s; };
  const table = () => { const out = []; for (;;) { if (i >= b.length) throw new Fail("Steam's game list is cut short"); const t = b[i++]; if (t === 8) return out; const k = text(), n = { 2: 4, 3: 4, 7: 8 }[t];
    if (t === 0) out.push({ t, k, v: table() }); else if (t === 1) out.push({ t, k, v: text() }); else if (n) { out.push({ t, k, v: b.subarray(i, i + n) }); i += n; } else throw new Fail(`Steam's game list has a part we don't know (${t})`); } };
  const root = table(); if (i !== b.length) throw new Fail("Steam's game list has more in it than we know"); return root;
}
const Z = Buffer.from([0]), writeList = (m) => Buffer.concat([...m.flatMap((e) => [Buffer.from([e.t]), e.k, Z, e.t === 0 ? writeList(e.v) : e.t === 1 ? Buffer.concat([e.v, Z]) : e.v]), Buffer.from([8])]);
const B = (s) => Buffer.from(s, "utf8"), str = (k, v) => ({ t: 1, k: B(k), v: B(v) }), num = (k, v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v >>> 0); return { t: 2, k: B(k), v: b }; };
const get = (e, k) => e.v.find((f) => f.k.toString().toLowerCase() === k.toLowerCase());
/** the list with our game in it once: a second setup renews the entry and keeps its number, its place and its last-played */
function addGame(raw, exe, icon) {
  const root = readList(raw); if (!writeList(root).equals(raw)) throw new Fail("Steam's game list doesn't read back the same"); if (root.length !== 1 || root[0].t !== 0) throw new Fail("Steam's game list isn't laid out as we know it");
  const list = root[0].v, q = `"${exe}"`, isOurs = (e) => e.t === 0 && (get(e, "AppName")?.v.toString() === NAME || /JetBikeJousting[^/]*\.AppImage/i.test(get(e, "Exe")?.v.toString() ?? ""));
  const old = list.find(isOurs), had = old && get(old, "appid")?.v.readUInt32LE(0), id = had || ((zlib.crc32 ? zlib.crc32(B(q + NAME)) : crc(B(q + NAME))) | 0x80000000) >>> 0;
  const e = { t: 0, k: B(""), v: [num("appid", id), str("AppName", NAME), str("Exe", q), str("StartDir", `"${path.dirname(exe)}"`), str("icon", icon), str("ShortcutPath", ""), str("LaunchOptions", ""), num("IsHidden", 0), num("AllowDesktopConfig", 1), num("AllowOverlay", 1),
    num("OpenVR", 0), num("Devkit", 0), str("DevkitGameID", ""), num("DevkitOverrideAppID", 0), num("LastPlayTime", (old && get(old, "LastPlayTime")?.v.readUInt32LE(0)) || 0), str("FlatpakAppID", ""), { t: 0, k: B("tags"), v: [] }] };
  const at = old ? list.indexOf(old) : list.length, next = list.filter((x) => !isOurs(x)); next.splice(Math.min(at, next.length), 0, e); next.forEach((x, n) => { x.k = B(String(n)); });
  return { data: writeList([{ ...root[0], v: next }]), id: id >>> 0 };
}
const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c; };   // for a Node without zlib.crc32

// ── the controller layout: one line in Steam's text file, keyed by the game's name in lower case ──
const KEY = NAME.toLowerCase(), WANT = ["controller_neptune_gamepad+mouse.vdf", "controller_neptune_gamepad_joystick.vdf", "controller_neptune_gamepad_fps.vdf"];
/** Steam's own "Gamepad" layout, under whichever name this Steam has it */
const pickLayout = (names) => WANT.find((n) => names.includes(n)) ?? names.filter((n) => /^controller_neptune.*gamepad/.test(n)).sort()[0] ?? null;
/** null: he already has a layout of his own for it, or it is set: leave it */
function setLayout(text, tpl) {
  if (!text.trim()) return `"controller_config"\n{\n\t"${KEY}"\n\t{\n\t\t"template"\t\t"${tpl}"\n\t}\n}\n`;
  if (new RegExp(`^\\s*"${KEY}"\\s*$`, "mi").test(text)) return null;
  const open = /^\s*"controller_config"\s*\{/i.exec(text), end = text.lastIndexOf("}"); if (!open || end < open[0].length) throw new Fail("Steam's controller file isn't laid out as we know it");
  return `${text.slice(0, end).replace(/[ \t]*$/, "")}\t"${KEY}"\n\t{\n\t\t"template"\t\t"${tpl}"\n\t}\n${text.slice(end)}`;
}

// ── files ──
const there = (f) => fs.existsSync(f);
function put(f, data) { fs.mkdirSync(path.dirname(f), { recursive: true }); if (there(f) && !there(f + ".before-jbj")) fs.copyFileSync(f, f + ".before-jbj"); fs.writeFileSync(f + ".jbj-new", data); fs.renameSync(f + ".jbj-new", f); }
const steamDir = (home) => [".local/share/Steam", ".steam/steam", ".steam/root"].map((d) => path.join(home, d)).find((d) => there(path.join(d, "userdata"))) ?? null;
/** the account to add it to: who signed in last; every account on the machine if Steam doesn't say */
function accounts(steam) {
  const all = fs.readdirSync(path.join(steam, "userdata")).filter((n) => /^[1-9]\d*$/.test(n)); let t = ""; try { t = fs.readFileSync(path.join(steam, "config/loginusers.vdf"), "utf8"); } catch { /* not said */ }
  const last = [...t.matchAll(/"(\d{17})"\s*\{([^}]*)\}/g)].find((m) => /"MostRecent"\s*"1"/i.test(m[2])), id = last && String(BigInt(last[1]) - ID0); return id && all.includes(id) ? [id] : all;
}
/** already in Steam, and from this very file's keeping place? */
function added(home) {
  const s = steamDir(home); if (!s) return false; const exe = path.join(home, "Games", FILE); if (!there(exe)) return false;
  return accounts(s).some((u) => { try { return fs.readFileSync(path.join(s, "userdata", u, "config/shortcuts.vdf")).includes(B(exe)); } catch { return false; } });
}

// ── the machine ──
/** our own library paths must not leak into the programs we start */
const cleanEnv = () => { const e = { ...process.env }; for (const k of ["LD_LIBRARY_PATH", "LD_PRELOAD", "APPDIR", "APPIMAGE", "ARGV0", "OWD", "GSETTINGS_SCHEMA_DIR", "XDG_DATA_DIRS_ORIG"]) delete e[k]; return e; };
const has = (c) => spawnSync("sh", ["-c", `command -v ${c}`], { env: cleanEnv() }).status === 0, running = (n) => spawnSync("pgrep", ["-x", n]).status === 0;
const start = (c, a) => { const p = spawn(c, a, { detached: true, stdio: "ignore", env: cleanEnv() }); p.on("error", () => {}); p.unref(); }, nap = (ms) => new Promise((r) => setTimeout(r, ms));
async function closeSteam(wait = 60000) {
  if (!running("steam")) return false; start("steam", ["-shutdown"]);
  for (const t0 = Date.now(); Date.now() - t0 < wait;) { await nap(400); if (!running("steam") && !running("steamwebhelper")) { await nap(600); return true; } }
  throw new Fail("Steam didn't close. Close it yourself (Steam → Exit), then press the button again");
}
/** the whole setup. `app`: this AppImage · `art`: our pictures · `say`: what is happening */
async function setup({ home, app, art, icon, say = () => {}, wait }) {
  const steam = steamDir(home); if (!steam) throw new Fail("Steam isn't on this machine yet. Start Steam once and sign in, then press the button again");
  const who = accounts(steam); if (!who.length) throw new Fail("Nobody has signed in to Steam here yet. Sign in once, then press the button again");
  say("Putting the game in your Games folder"); const dir = path.join(home, "Games"), exe = path.join(dir, FILE); fs.mkdirSync(dir, { recursive: true });
  if (path.resolve(app) !== exe && !(there(exe) && fs.realpathSync(exe) === fs.realpathSync(app))) { await fs.promises.copyFile(app, exe + ".new"); fs.renameSync(exe + ".new", exe); } fs.chmodSync(exe, 0o755);
  const pic = path.join(dir, ".jetbike-jousting.png"); fs.copyFileSync(icon, pic);
  // read everything before Steam is closed: a surprise in a file stops us with nothing touched
  const list = (u) => path.join(steam, "userdata", u, "config/shortcuts.vdf"), raw = (u) => (there(list(u)) ? fs.readFileSync(list(u)) : Buffer.from("\0shortcuts\0\b\b", "latin1")); for (const u of who) addGame(raw(u), exe, pic);
  say("Closing Steam for a moment"); const was = await closeSteam(wait); let layout = true;
  say("Adding JetBike Jousting to your library");
  for (const u of who) {
    const { data, id } = addGame(raw(u), exe, pic); put(list(u), data);
    const grid = path.join(steam, "userdata", u, "config/grid"); fs.mkdirSync(grid, { recursive: true });
    for (const [f, to] of [["cover.jpg", `${id}p.jpg`], ["wide.jpg", `${id}.jpg`], ["hero.jpg", `${id}_hero.jpg`], ["logo.png", `${id}_logo.png`]]) fs.copyFileSync(path.join(art, f), path.join(grid, to));
    say("Setting up the controls");
    try {
      const tpl = pickLayout(fs.readdirSync(path.join(steam, "controller_base/templates"))); if (!tpl) throw new Fail("no gamepad layout in this Steam");
      const f = path.join(steam, "steamapps/common/Steam Controller Configs", u, "config/configset_controller_neptune.vdf"), next = setLayout(there(f) ? fs.readFileSync(f, "utf8") : "", tpl); if (next) put(f, next);
    } catch { layout = false; }   // the game is in the library all the same; Steam's own default is usually a gamepad
  }
  return { exe, layout, was };
}
/** back to where a Deck is played; false: this machine has no Game Mode */
function gameMode() { if (!has("steamos-session-select")) return false; start("steamos-session-select", ["gamescope"]); return true; }
module.exports = { setup, added, steamDir, gameMode, hasGameMode: () => has("steamos-session-select"), openSteam: () => start("steam", []), Fail, readList, writeList, addGame, setLayout, pickLayout, accounts };
