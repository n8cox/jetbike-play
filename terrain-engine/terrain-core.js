// terrain-core.js — JBJ free-ride terrain engine prototype core (2027-01-01).
// Pure, deterministic, no THREE, no DOM: the same height(x,z) builds chunk meshes,
// drives the bike (collision), places scatter, and runs headless in node tests.
// Extends journey.ts ground()/shapeOf()/BIOMES + volcano.ts shape() laws:
// one analytic ground function is the single source of truth (terrain.ts contract).
export const SEED = 8;
const ss = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// seeded integer hash (deterministic across loads/machines; journey.ts hash() is sin-based, this is stabler)
// seeded permutation table: deterministic, ~10x cheaper than imul hashing (chunk-build budget)
const PERM = (() => { const p = [...Array(256).keys()]; let sd = SEED * 2654435761 >>> 0;
  const rnd = () => (sd = Math.imul(sd ^ (sd >>> 15), 2246822519) >>> 0) / 4294967296;
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  return [...p, ...p]; })();
export function hash2(x, y, s = SEED) {
  return PERM[(PERM[(x + s * 37) & 255] + y + s * 91) & 255] / 256;
}
function vnoise(x, y, s = SEED) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, s), b = hash2(ix + 1, iy, s), c = hash2(ix, iy + 1, s), d = hash2(ix + 1, iy + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, oct = 5, s = SEED) { let sum = 0, a = 0.5, n = 0; for (let i = 0; i < oct; i++) { sum += a * vnoise(x, y, s + i * 17); x *= 2.02; y *= 2.02; n += a; a *= 0.5; } return sum / n; }
function ridged(x, y, oct = 4, s = SEED) { let sum = 0, a = 0.55, n = 0, w = 1; for (let i = 0; i < oct; i++) { const r = 1 - Math.abs(vnoise(x, y, s + i * 31) * 2 - 1); sum += a * r * r * w; w = clamp(r * 1.6, 0, 1); x *= 2.11; y *= 2.11; n += a; a *= 0.5; } return sum / n; }

// ── BIOMES: journey.ts BIOMES kinds, but placed by climate fields, not road distance ──
// moisture + heat fields (very low freq) pick the biome; edges wander, shape blends
// over ~90 m so the sheet never tears (journey.ts ground() boundary law).
export const BIOMES = [
  { kind: "salt",   name: "THE SALT FLATS",   dirt: [0.96,0.94,0.91], rock: [0.85,0.83,0.79], crest: [1,1,1],          fog: "#f7ead8", amp: 0.08 },
  { kind: "basalt", name: "THE BASALT FIELDS",dirt: [0.18,0.16,0.16], rock: [0.07,0.06,0.08], crest: [0.29,0.26,0.25], fog: "#5a3428", amp: 0.95 },
  { kind: "oasis",  name: "THE OASIS",        dirt: [0.23,0.46,0.15], rock: [0.24,0.42,0.16], crest: [0.65,0.83,0.37], fog: "#cfe8c6", amp: 0.45 },
  { kind: "mesa",   name: "RED ROCK",         dirt: [0.78,0.38,0.18], rock: [0.49,0.14,0.08], crest: [0.95,0.65,0.42], fog: "#f0a868", amp: 1.0 },
  { kind: "dunes",  name: "THE GOLDEN DUNES", dirt: [0.93,0.75,0.40], rock: [0.78,0.54,0.23], crest: [0.98,0.88,0.63], fog: "#f6d088", amp: 0.7 },
];
export function climate(x, z) {
  // fBm lives in ~0.32..0.68; stretch to full range or biome centres are unreachable
  const m = clamp((fbm(x * 0.00085 + 40, z * 0.00085, 2, SEED + 101) - 0.5) * 2.9 + 0.5, 0, 1);
  const t = clamp((fbm(x * 0.00072, z * 0.00072 + 80, 2, SEED + 202) - 0.5) * 2.9 + 0.5, 0, 1);
  return { m, t };
}
const weightCache = new Map();
function weightsAtCell(cx, cz) {   // pure function of cell centre: call-order independent, deterministic
  const key = (cx + 8192) * 16384 + (cz + 8192);
  if (weightCache.has(key)) return weightCache.get(key);
  const w = biomeWeightsRaw(cx * 24, cz * 24);
  if (weightCache.size > 8192) weightCache.clear(); weightCache.set(key, w); return w;
}
function biomeWeights(x, z) {   // bilinear over 24 m climate cells: smooth, no step seams
  const fx = x / 24, fz = z / 24, cx = Math.floor(fx), cz = Math.floor(fz), u = fx - cx, v = fz - cz;
  const A = weightsAtCell(cx, cz), B = weightsAtCell(cx + 1, cz), C = weightsAtCell(cx, cz + 1), D = weightsAtCell(cx + 1, cz + 1);
  return A.map((a, i) => a + (B[i] - a) * u + (C[i] - a) * v + (a - B[i] - C[i] + D[i]) * u * v);
}
function biomeWeightsRaw(x, z) {
  const { m, t } = climate(x, z);
  // score each biome in climate space; softmax-ish weights give wandering hard-ish edges
  const C = [[0.30,0.55],[0.22,0.85],[0.78,0.45],[0.42,0.72],[0.18,0.35]]; // [m,t] centres
  const w = C.map(([cm, ct]) => Math.exp(-(((m-cm)**2) + ((t-ct)**2)) / 0.045));
  const sum = w.reduce((a, b) => a + b, 0); return w.map(v => v / sum);
}
export function biomeAt(x, z) { const w = biomeWeights(x, z); let bi = 0; w.forEach((v, i) => { if (v > w[bi]) bi = i; }); return BIOMES[bi]; }

// ── FEATURE DIRECTOR: "shaped toward real interesting stuff" ──
// The world is divided into 720 m cells. Each cell hashes to ONE authored feature
// stamp (or none) placed off-centre: crater, canyon, ridge pass, bowl, spire field,
// dune sea. Stamps are volcano.ts-style pure shapes blended by smoothstep weight,
// so a landmark is always on the horizon and free ride has destinations, not mush.
// Feature height is capped and its flanks are graded (rideability law R3 below).
export const CELL = 720;
const FEATURES = ["crater", "canyon", "ridge", "bowl", "spires", "none", "crater", "ridge"];
const featureCache = new Map();
export function featureAt(cx, cz) {
  const key = (cx + 4096) * 8192 + (cz + 4096); if (featureCache.has(key)) return featureCache.get(key);
  const f = featureAtRaw(cx, cz); if (featureCache.size > 4096) featureCache.clear(); featureCache.set(key, f); return f;
}
function featureAtRaw(cx, cz) {
  const kind = FEATURES[Math.floor(hash2(cx, cz, SEED + 7) * FEATURES.length)];
  const fx = (cx + 0.25 + hash2(cx, cz, SEED + 8) * 0.5) * CELL;
  const fz = (cz + 0.25 + hash2(cx, cz, SEED + 9) * 0.5) * CELL;
  const rot = hash2(cx, cz, SEED + 10) * Math.PI;
  const scale = 0.8 + hash2(cx, cz, SEED + 11) * 0.55;
  return { kind, fx, fz, rot, scale, cx, cz };
}
function stamp(f, x, z) {
  if (f.kind === "none") return null;
  const dx = x - f.fx, dz = z - f.fz, r = Math.hypot(dx, dz);
  const R = 390 * f.scale; if (r > R * 1.35) return null;
  const w = ss(R * 1.35, R * 0.72, r); if (w <= 0) return null;
  let h = 0;
  if (f.kind === "crater") {           // volcano.ts cone()/bowl(), gentler: free-ride rim you can climb anywhere
    const rim = 124 * f.scale, pool = rim - 46;
    if (r < 118 * f.scale) h = pool + 6 * Math.sin(Math.atan2(dz, dx) * 7) * 0.3;
    else if (r < 162 * f.scale) h = lerp(pool, rim, ss(118 * f.scale, 162 * f.scale, r));
    else h = rim * Math.pow(Math.max(0, 1 - (r - 162 * f.scale) / (R - 162 * f.scale)), 1.55);
    h += ridged(x * 0.01, z * 0.01, 3, SEED + 55) * 7 * ss(40, 160, r);   // radial gully roughness on flanks
  } else if (f.kind === "canyon") {    // a carved channel you can drop into and ride along
    const ca = Math.cos(f.rot), sa = Math.sin(f.rot);
    const along = dx * ca + dz * sa, across = -dx * sa + dz * ca + Math.sin(along * 0.006) * 46;
    const depth = 42 * f.scale, half = 34;
    h = -depth * ss(half * 2.6, half * 0.55, Math.abs(across)) * ss(R, R * 0.35, Math.abs(along));
    h += ridged(x * 0.008 + 9, z * 0.008, 3, SEED + 66) * 10 * ss(half, half * 3, Math.abs(across)); // walls
  } else if (f.kind === "ridge") {     // a long crest with a pass: climb, crest, launch off the far side
    const ca = Math.cos(f.rot), sa = Math.sin(f.rot);
    const along = dx * ca + dz * sa, across = -dx * sa + dz * ca;
    const crestH = 88 * f.scale * (0.72 + 0.28 * Math.sin(along * 0.004 + 2));   // the dip is the pass
    h = crestH * Math.exp(-(across * across) / (2 * 95 * 95)) * ss(R * 1.2, R * 0.4, Math.abs(along));
    h += ridged(x * 0.012, z * 0.012, 3, SEED + 77) * 6;
  } else if (f.kind === "bowl") {      // amphitheatre: ride the walls like a half-pipe
    const rim = 60 * f.scale;
    h = rim * Math.pow(ss(30, R * 0.92, r), 1.7) - 8 * ss(120, 0, r);
  } else if (f.kind === "spires") {    // terraced towers (mesa shapeOf, authored): weave between them
    const cell = 74, gx = Math.floor(x / cell), gz = Math.floor(z / cell);
    const hh = hash2(gx, gz, SEED + 88);
    const lx = (x - (gx + 0.5) * cell), lz = (z - (gz + 0.5) * cell), lr = Math.hypot(lx, lz);
    const tower = hh > 0.45 ? (hh - 0.45) * 96 * f.scale : 0;   // capped: flank grade stays rideable-ish
    h = tower * ss(cell * 0.60, cell * 0.20, lr);
    h = Math.floor(h / 7) * 7 + ss(0.45, 1, (h % 7) / 7) * 7;   // terraced strata, smoothed riser
  }
  return { h, w };
}

// ── THE GROUND ──
// Base country: domain-warped hills (warp breaks fBm isotropy — the mush cure),
// biome shapeOf() per journey.ts, then feature stamps override by weight.
function shapeOf(kind, x, z, hills) {
  switch (kind) {
    case "salt": return hills * 0.08 + (vnoise(x * 0.3, z * 0.3, SEED + 3) - 0.5) * 0.12;
    case "basalt": return hills * 0.9 + ridged(x * 0.012 + 9, z * 0.012, 4, SEED + 4) * 17;
    case "oasis": return hills * 0.45 - ss(0.62, 0.38, fbm(x * 0.01 + 4, z * 0.01, 4, SEED + 5)) * 5.5;
    case "mesa": { const h = hills * 1.35 + 16, q = Math.floor(h / 7) * 7; return q + ss(0.78, 1, (h - q) / 7) * 7; }
    case "dunes": return hills * 0.3 + Math.sin(x * 0.045 + Math.sin(z * 0.011) * 2.4 + fbm(x * 0.004, z * 0.004 + 3, 3, SEED + 6) * 5) * 7.5;
  }
  return hills;
}
export function height(x, z) {
  // domain warp: sample coords pushed by low-freq noise (terrain research 2026-12-29)
  const wx = x + (fbm(x * 0.0016, z * 0.0016, 2, SEED + 21) - 0.5) * 190;
  const wz = z + (fbm(x * 0.0016 + 60, z * 0.0016, 2, SEED + 22) - 0.5) * 190;
  const hills = (fbm(wx * 0.0052, wz * 0.0052, 4, SEED) - 0.46) * 52
              + (fbm(wx * 0.021, wz * 0.021, 3, SEED + 1) - 0.5) * 7;
  const w = biomeWeights(x, z);
  let i0 = 0, i1 = 1; for (let i = 0; i < 5; i++) { if (w[i] > w[i0]) { i1 = i0; i0 = i; } else if (i !== i0 && w[i] > w[i1]) i1 = i; }
  const land = (w[i0] * shapeOf(BIOMES[i0].kind, wx, wz, hills) + w[i1] * shapeOf(BIOMES[i1].kind, wx, wz, hills)) / Math.max(w[i0] + w[i1], 1e-6);
  // feature stamps from this cell and neighbours (stamps can cross cell edges)
  const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  let h = land;
  for (let j = cz - 1; j <= cz + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
    const s = stamp(featureAt(i, j), x, z);
    if (s) h = lerp(h, land * 0.25 + s.h, s.w * 0.92);
  }
  return h;
}
export function normal(x, z, e = 1.6) {
  const dx = height(x + e, z) - height(x - e, z), dz = height(x, z + e) - height(x, z - e);
  const inv = 1 / Math.hypot(dx, 2 * e, dz); return [-dx * inv, 2 * e * inv, -dz * inv];
}
export function slopeDeg(x, z, e = 2.2) {   // slopefix.ts BASE law: sampled over ±2.2 m
  const gx = (height(x + e, z) - height(x - e, z)) / (2 * e), gz = (height(x, z + e) - height(x, z - e)) / (2 * e);
  return Math.atan(Math.hypot(gx, gz)) * 180 / Math.PI;
}
// colour: biome palette by slope/height with noise-jittered edges (no contour bands)
export function colorAt(x, z, h, ny) {
  const w = biomeWeights(x, z);
  let dirt = [0,0,0], rock = [0,0,0], crest = [0,0,0];
  for (let i = 0; i < 5; i++) for (let c = 0; c < 3; c++) {
    dirt[c] += w[i] * BIOMES[i].dirt[c]; rock[c] += w[i] * BIOMES[i].rock[c]; crest[c] += w[i] * BIOMES[i].crest[c];
  }
  const slope = 1 - ny, jit = (vnoise(x * 0.09, z * 0.09, SEED + 33) - 0.5) * 0.10;
  const rockK = ss(0.10 + jit, 0.30 + jit, slope);              // rock faces past ~26°
  const crestK = ss(46, 92, h) * (1 - rockK);                   // pale crests up high
  const grain = 0.86 + vnoise(x * 0.55, z * 0.55, SEED + 44) * 0.20 + vnoise(x * 0.045, z * 0.045, SEED + 45) * 0.14;
  const strata = 1 - rockK * 0.16 * (0.5 + 0.5 * Math.sin(h * 1.15 + vnoise(x*0.02,z*0.02,SEED+46)*3));
  return [0,1,2].map(c => Math.pow(clamp(lerp(lerp(dirt[c], rock[c], rockK), crest[c], crestK) * grain * strata, 0, 1), 2.2));  // palette is sRGB, vertex colours are linear
}
export const LAWS = {
  R1: "one height(x,z): mesh vertices, bike collision, scatter, minimap — terrain.ts contract",
  R2: "deterministic seed 8: same seed = same world, every load, every machine",
  R3: "rideable-first: >=65% of ground <=25deg, feature flanks graded, cliffs are the exception you choose",
  R4: "a landmark every 720m cell: crater/canyon/ridge/bowl/spires — horizon always has a destination",
  R5: "chunk streaming budgeted: build slices per frame, LOD by distance, skirt seams (terrain.ts)",
  R6: "phone budget: <=9x9 chunks, <=120k terrain tris visible, 1 terrain draw call per chunk, instanced scatter",
};
