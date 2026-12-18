// update.cjs — THE APP KEEPS ITSELF CURRENT (12-16, Nathan: "We aren't managing disparate versions - all platforms get the latest,
// always!"). The app carries a copy of the game so it plays with no network; when there is one, it takes each new build from the
// live site, every file proved by its sha-256 against files.json, and only a whole build is ever put in place. The page then finds
// the newer version.json by itself and swaps at the menu, never in a bout (web/src/main.ts, SAFE UPDATES).
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };

/** `bundle`: the game inside the app · `store`: where newer builds are kept · `live`: the site · `get`: fetch */
module.exports = function updater({ bundle, store, live, get, log = () => {} }) {
  const ver = (d) => read(path.join(d, "version.json"))?.v ?? 0;
  const inside = (root, rel) => { const f = path.normalize(path.join(root, rel)); return f.startsWith(root + path.sep) ? f : null; };
  let kept = []; try { kept = fs.readdirSync(store).filter((n) => /^\d+$/.test(n)).map((n) => path.join(store, n)); } catch { /* none yet */ }
  // newest first; the app's own copy always last, so a file is found even if a kept build has been damaged
  const dirs = [...kept.filter((d) => ver(d) > ver(bundle)).sort((a, b) => ver(b) - ver(a)).slice(0, 1), bundle];
  try { for (const n of fs.readdirSync(store)) if (!dirs.includes(path.join(store, n))) fs.rmSync(path.join(store, n), { recursive: true, force: true }); } catch { /* nothing kept */ }
  let busy = false;
  return {
    get version() { return ver(dirs[0]); },
    /** the file a page asked for: the current build's, else an older one's (a bout already running may still want it) */
    file(rel) { for (const d of dirs) { const f = inside(d, rel); if (f && fs.existsSync(f) && fs.statSync(f).isFile()) return f; } return null; },
    /** take a newer build if there is one. true: it is in place */
    async check() {
      if (busy) return false; busy = true;
      try {
        const fresh = async (f) => { const r = await get(live + encodeURI(f) + `?c=${Date.now()}`, { cache: "no-store" }); if (!r.ok) throw new Error(`${f}: ${r.status}`); return Buffer.from(await r.arrayBuffer()); };
        if (!(JSON.parse(await fresh("version.json")).v > ver(dirs[0]))) return false;
        const raw = await fresh("files.json"), m = JSON.parse(raw);
        if (!m.sums || !(m.v > ver(dirs[0]))) return false;   // a build from before the sums can't be proved
        const to = path.join(store, String(m.v)), part = to + ".part", names = Object.keys(m.files); let got = 0;
        fs.mkdirSync(part, { recursive: true });
        const one = async (f) => {
          const out = inside(part, f); if (!out || !m.sums[f]) throw new Error(`bad name or no sum: ${f}`);
          const ok = (p) => { try { return fs.statSync(p).size === m.files[f] && sha(fs.readFileSync(p)) === m.sums[f]; } catch { return false; } };
          if (ok(out)) return;   // a download that was cut off goes on from here
          fs.mkdirSync(path.dirname(out), { recursive: true });
          const had = dirs.map((d) => inside(d, f)).find((p) => p && ok(p)); if (had) return fs.copyFileSync(had, out);   // unchanged: no download
          const b = await fresh(f); if (sha(b) !== m.sums[f]) throw new Error(`${f}: not the file that was published`);
          fs.writeFileSync(out, b); got += b.length;
        };
        await Promise.all([0, 1, 2, 3].map(async () => { for (let f; (f = names.pop()); ) await one(f); }));
        fs.writeFileSync(path.join(part, "files.json"), raw); fs.writeFileSync(path.join(part, "version.json"), JSON.stringify({ v: m.v }));
        fs.rmSync(to, { recursive: true, force: true }); fs.renameSync(part, to); dirs.unshift(to); log(`build ${m.v} in place, ${(got / 1e6).toFixed(1)} MB downloaded`); return true;
      } catch (e) { log(`no update: ${e.message}`); return false; } finally { busy = false; }
    },
  };
};
