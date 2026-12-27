// openin.js: THE GAME OPENED INSIDE ANOTHER APP (12-27; Nathan, 12-25: don't let them play in an app's own browser, show the trailer and a button that opens a real one. Muse's spec: PR 75).
// index.html decides (its first script) and loads this instead of the game: no game code runs here and nothing is saved.
//   · Android: the button hands the link to the phone, which opens it in the player's own browser.
//   · iPhone, most apps: it asks for Safari. Facebook, Instagram and Threads don't let a page do that, so there it goes straight to the two taps that do.
//   · Nothing tells a page whether it worked. If it is still on screen after a moment, the two taps come up.
// The words for each app's menu are from what others report (12-27), not from every app and phone: change them in APPS. Proven by tools/qa/openin_check.mjs.
(function () {
  var W = window.__openin, D = document, ios = W.ios, meta = /^(facebook|instagram|threads|messenger)$/.test(W.app);
  var APPS = {   // its name, what its menu calls it, and whether the menu is known to be at the top right (then an arrow points there)
    instagram: ["Instagram", "Open in external browser", 1], threads: ["Threads", "Open in external browser", 1],
    facebook: ["Facebook", ios ? "Open in Safari</b> or <b>Open in external browser" : "Open in browser"], messenger: ["Messenger", ios ? "Open in Safari</b> or <b>Open in external browser" : "Open in browser"],
    tiktok: ["TikTok", "Open in browser"], x: ["X", "Open in browser"], linkedin: ["LinkedIn", "Open in browser"], snapchat: ["Snapchat", ios ? "Open in Safari" : "Open in browser"], pinterest: ["Pinterest", "Open in browser"],
  };
  var A = APPS[W.app] || ["", "Open in browser"], q = new URLSearchParams(location.search);

  // THE LINK that goes out: the same game link, without the app's own tags, and with the app it came out of (qa.ts counts it). The page takes it as its own address, so the app's menu opens it too
  ["fbclid", "igsh", "igshid", "mibextid", "ttclid", "twclid", "li_fat_id"].forEach(function (k) { q.delete(k); }); q.set("out", W.app);
  var link = location.origin + location.pathname + "?" + q + location.hash;
  try { history.replaceState(null, "", link); } catch (e) { /* the old address opens the game as well */ }
  var bare = link.split("#")[0].replace(/^https?:\/\//, ""), scheme = location.protocol.slice(0, -1);   // an intent has no room for the # part
  var intent = function (pkg) { return "intent://" + bare + "#Intent;scheme=" + scheme + ";action=android.intent.action.VIEW;" + (pkg ? "package=" + pkg + ";" : "") + "end"; };

  // what they came for, if the link says
  var why = q.has("ride") || q.has("link") ? "A FRIEND WANTS TO JOUST YOU" : q.has("swap") ? "A FRIEND HAS A SWAP FOR YOU" : q.get("gift") === "lance" ? "GET THE FREE CANDY CANE LANCE" : "FREE TO PLAY. NOTHING TO INSTALL";

  var css = D.createElement("style"); css.textContent = [
    ":root{--ink:#0b0806;--gold:#ffd34d;--paper:#f4ead8}*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}html,body{margin:0;height:100%;background:#120d0a;color:var(--paper);font:16px/1.4 'Trebuchet MS',system-ui,sans-serif}",
    "#oi{position:fixed;inset:0;overflow:auto;display:flex;flex-direction:column;align-items:center;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}",
    "#oi .film{position:relative;flex:none;width:100%;display:flex;justify-content:center;overflow:hidden;background:#120d0a;border-bottom:4px solid var(--ink)}",
    "#oi .film::before{content:'';position:absolute;inset:-24px;background:url(trailer.jpg) center/cover;filter:blur(14px) brightness(.45)}",
    "#oi video{position:relative;display:block;width:min(100vw,50vh);height:min(100vw,50vh);background:url(trailer.jpg) center/cover}",
    "#oi .play{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:84px;height:84px;border-radius:50%;border:4px solid var(--ink);background:var(--gold);box-shadow:0 5px 0 var(--ink);padding:0;cursor:pointer}#oi .play::after{content:'';position:absolute;left:31px;top:20px;border:18px solid transparent;border-left:28px solid var(--ink);border-right:0}",
    "#oi .play[hidden]{display:none}",
    "#oi .say{flex:1 0 auto;width:100%;max-width:460px;display:flex;flex-direction:column;justify-content:center;gap:9px;padding:8px 20px 14px;text-align:center}",
    "#oi h1,#oi h2,#oi .why,#oi button.b{font-family:Bangers,'Trebuchet MS',sans-serif;font-weight:400;letter-spacing:.04em;margin:0}",
    "#oi h1{font-size:40px;line-height:.95;color:var(--gold);-webkit-text-stroke:6px var(--ink);paint-order:stroke fill;transform:rotate(-2deg)}#oi .why{font-size:19px;color:#fff}#oi p{margin:0;font-size:15px}",
    "#oi button.b{display:block;width:100%;min-height:48px;padding:10px;border:4px solid var(--ink);border-radius:3px;box-shadow:5px 5px 0 var(--ink);color:#fff;font-size:20px;cursor:pointer;transform:skewX(-6deg);background:#3b4250;-webkit-text-stroke:4px var(--ink);paint-order:stroke fill}#oi button.b:active{transform:skewX(-6deg) translate(3px,3px);box-shadow:2px 2px 0 var(--ink)}#oi button.go{background:#39b964;font-size:27px;padding:13px 8px}",
    "#oi a{color:var(--gold)}#oi .tiny{font-size:13px;opacity:.85}",
    "#how{position:fixed;inset:0;z-index:5;background:rgba(11,8,6,.86);display:flex;align-items:center;justify-content:center;padding:84px 18px 18px;overflow:auto}#how[hidden]{display:none}#how .c{width:min(420px,100%);background:#1c1814;border:4px solid var(--ink);box-shadow:6px 6px 0 var(--ink);border-radius:12px;padding:18px;display:flex;flex-direction:column;gap:12px;margin:auto}",
    "#how h2{font-size:27px;line-height:1.05;color:var(--gold)}#how ol{margin:0;padding-left:26px;font-size:18px;line-height:1.5}#how .dots{letter-spacing:.1em;border:2px solid currentColor;border-radius:8px;padding:0 7px;white-space:nowrap}#how input{width:100%;font:15px system-ui;padding:9px;border:3px solid var(--ink);border-radius:8px;background:var(--paper);color:var(--ink)}",
    "#how .arrow{position:fixed;right:10px;top:calc(6px + env(safe-area-inset-top));width:74px;height:74px;animation:oi-up .7s ease-in-out infinite alternate}@keyframes oi-up{to{transform:translate(5px,-7px)}}",
    "@media (min-aspect-ratio:1/1){#oi{flex-direction:row}#oi .film{width:auto;height:100%;align-items:center;border:0;border-right:4px solid var(--ink)}#oi video{width:min(52vw,100vh);height:min(52vw,100vh)}#oi .say{flex:1 1 0;margin:auto}#how{padding-top:18px}#how .c{margin-right:90px}}",
    "@media (max-height:560px) and (max-aspect-ratio:1/1){#oi video{width:36vh;height:36vh}#oi h1{font-size:32px}#oi .why{font-size:17px}#oi p{font-size:14px;line-height:1.3}#oi .say{gap:7px}#oi button.go{font-size:23px;padding:8px}}",
    "@media (max-height:420px){#oi h1{font-size:32px}#oi .say{gap:7px;padding:8px 18px}#oi button.go{font-size:23px;padding:9px 8px}}",
    "@media (prefers-reduced-motion:reduce){#how .arrow{animation:none}}",
  ].join("\n"); D.head.appendChild(css);

  var el = D.createElement("main"); el.id = "oi";
  el.innerHTML = '<div class="film"><video src="trailer.mp4" poster="trailer.jpg" muted loop playsinline webkit-playsinline preload="metadata" aria-label="Trailer: riders on jet bikes joust in an arena, race a figure eight, ride a canyon of lava and build a bike"></video><button class="play" id="oi-play" aria-label="Play the trailer" hidden></button></div>'
    + '<div class="say"><h1>JETBIKE JOUSTING</h1><div class="why">' + why + '</div>'
    + '<p>' + (A[0] ? "You're in " + A[0] + "'s built-in browser." : "You're in an app's built-in browser.") + ' Your own browser gives the game the whole screen and its sound, and keeps your garage.</p>'
    + '<button class="b go" id="oi-go">OPEN IN YOUR BROWSER</button><button class="b" id="oi-copy">COPY THE LINK</button>'
    + (W.sure ? "" : '<p class="tiny">Already in your own browser? <a href="#" id="oi-stay">Play here</a></p>') + '</div>'
    + '<div id="how" role="dialog" aria-modal="true" aria-labelledby="oi-h" hidden>' + (A[2] ? '<svg class="arrow" viewBox="0 0 74 74" aria-hidden="true"><path d="M10 66 48 28M22 16h38v38" fill="none" stroke="#0b0806" stroke-width="20"/><path d="M10 66 56 20M24 18h34v34" fill="none" stroke="#ffd34d" stroke-width="10"/></svg>' : "")
    + '<div class="c"><h2 id="oi-h">TWO TAPS AND YOU RIDE</h2><ol><li>Tap <b class="dots" aria-label="the three dots">' + (ios || meta ? "•••" : "⋮") + '</b> ' + (A[2] ? "at the top right" : "at the edge of the screen, usually the top right") + '</li><li>Tap <b>' + A[1] + '</b></li></ol>'
    + '<p>Not there? Copy the link and paste it into ' + (ios ? "Safari" : "Chrome") + '.</p><input id="oi-link" readonly aria-label="The game\'s link">'
    + (ios ? "" : '<button class="b go" id="oi-chrome">TRY CHROME</button>') + '<button class="b" id="oi-copy2">COPY THE LINK</button><button class="b" id="oi-back">BACK</button></div></div>';
  D.body.appendChild(el);
  var $ = function (id) { return D.getElementById(id); }, how = $("how"), film = el.querySelector("video"), play = $("oi-play"); $("oi-link").value = link;

  // the trailer: by itself where that's allowed, by a tap where the phone saves power or data, or its owner wants less motion
  film.muted = true;
  var roll = function () { var p = film.play(); play.hidden = true; if (p && p.catch) p.catch(function () { play.hidden = false; }); };
  if (matchMedia("(prefers-reduced-motion:reduce)").matches || (navigator.connection && navigator.connection.saveData)) play.hidden = false; else roll();
  play.onclick = roll; film.addEventListener("error", function () { play.hidden = true; });   // no film: its picture stays
  D.addEventListener("visibilitychange", function () { if (!D.hidden && play.hidden) roll(); });

  var show = function () { how.hidden = false; $("oi-h").tabIndex = -1; $("oi-h").focus(); };
  /** hand the link to the phone; still here after a moment, show the two taps */
  var leave = function (to) {
    var gone = false, off = function () { if (D.hidden) gone = true; }, left = function () { gone = true; };
    D.addEventListener("visibilitychange", off); addEventListener("pagehide", left); addEventListener("blur", left);
    location.href = to;
    setTimeout(function () { D.removeEventListener("visibilitychange", off); removeEventListener("pagehide", left); removeEventListener("blur", left); if (!gone) show(); }, 1600);
  };
  $("oi-go").onclick = function () { if (!ios) leave(intent()); else if (meta) show(); else leave("x-safari-" + link); };
  if ($("oi-chrome")) $("oi-chrome").onclick = function () { location.href = intent("com.android.chrome"); };
  $("oi-back").onclick = function () { how.hidden = true; };
  how.onclick = function (e) { if (e.target === how) how.hidden = true; };
  if ($("oi-stay")) $("oi-stay").onclick = function (e) { e.preventDefault(); try { sessionStorage.setItem("jbj.openin.stay", "1"); } catch (x) { /* the address says it too */ } q.delete("out"); q.set("stay", "1"); location.replace(location.pathname + "?" + q + location.hash); };

  var copy = function (b) {
    var say = function (ok) { b.textContent = ok ? "COPIED. PASTE IT IN YOUR BROWSER" : "HOLD THE LINK TO COPY IT"; if (!ok) { show(); $("oi-link").select(); } setTimeout(function () { b.textContent = "COPY THE LINK"; }, 4000); };
    var old = function () { var t = D.createElement("textarea"), ok = false; t.value = link; t.readOnly = true; t.style.cssText = "position:fixed;top:0;opacity:0"; D.body.appendChild(t); t.select(); t.setSelectionRange(0, link.length); try { ok = D.execCommand("copy"); } catch (e) { /* not allowed */ } t.remove(); say(ok); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(function () { say(true); }, old); else old();
  };
  $("oi-copy").onclick = function () { copy(this); }; $("oi-copy2").onclick = function () { copy(this); };
})();
