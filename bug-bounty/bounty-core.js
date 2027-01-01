// Bug Bounty core — Nathan 2027-01-01: list in store, sign up, hunt bugs for Sims.
// Priced off standing schedule bot-incentives-2026-12-31/PRICING-FORMULA.md:
// defect confirmed minor/major/blocker 250/500/1000, quality x0.5/1/1.5, dupes 0,
// caps 5,000/hunter/month, 20,000 program/month. Sims game-only, never convert/transfer.
// Pay lane already in game: tickets.ts desk `award` -> earn("report", owed, once:...) idempotent.
export const LISTING = {
  id: "bug_bounty", name: "BUG BOUNTY", price: "FREE — SIGN UP",
  say: "Hunt bugs in the game. A confirmed bug pays Sims into your purse.",
  tiers: { minor: 250, major: 500, blocker: 1000 },
  quality: { thin: 0.5, solid: 1.0, exceptional: 1.5 },
  verifyFix: 300, caps: { perBug: 1500, perHunterMonth: 5000, programMonth: 20000 },
};
const norm = (s) => String(s ?? "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
export class BugBounty {
  constructor() { this.hunters = new Map(); this.reports = new Map(); this.paidMonth = new Map(); this.programPaid = 0; this.seq = 0; }
  signup(hunter) { const id = norm(hunter); if (!id) return { ok: false, why: "no hunter id" };
    if (this.hunters.has(id)) return { ok: true, already: true, sims: 0 }; // signup itself pays 0: no farm
    this.hunters.set(id, { id, signedUp: true }); return { ok: true, sims: 0 }; }
  report(hunter, r = {}) { const id = norm(hunter);
    if (!this.hunters.has(id)) return { ok: false, why: "sign up first" };
    for (const f of ["build", "steps", "expected", "actual"]) if (!String(r[f] ?? "").trim()) return { ok: false, why: `missing ${f}` };
    const fp = norm(r.fingerprint || `${r.part}|${r.steps}`);
    const dupe = [...this.reports.values()].find((x) => x.fingerprint === fp && x.status !== "rejected");
    const rid = `bug-${++this.seq}`;
    this.reports.set(rid, { rid, hunter: id, fingerprint: fp, status: dupe ? "duplicate" : "open", dupeOf: dupe?.rid, ...r });
    return { ok: true, rid, duplicate: !!dupe, sims: 0 }; } // report alone pays 0
  confirm(rid, { by, severity, quality = "solid", known = false } = {}) {
    const r = this.reports.get(rid); if (!r) return { ok: false, why: "no report" };
    if (r.status === "duplicate") return { ok: true, sims: 0, why: "duplicate: first confirmed reporter only" };
    if (r.status !== "open") return { ok: false, why: `already ${r.status}` };
    if (norm(by) === r.hunter) return { ok: false, why: "maker cannot confirm own report" };
    if (known) { r.status = "known"; return { ok: true, sims: 0, why: "already known" }; }
    const base = LISTING.tiers[severity], q = LISTING.quality[quality];
    if (!base || !q) return { ok: false, why: "bad severity/quality" };
    let sims = Math.min(LISTING.caps.perBug, Math.round(base * q / 5) * 5);
    const hunterPaid = this.paidMonth.get(r.hunter) ?? 0;
    sims = Math.max(0, Math.min(sims, LISTING.caps.perHunterMonth - hunterPaid, LISTING.caps.programMonth - this.programPaid));
    r.status = "confirmed"; r.award = sims; // desk writes this to ticket `award`; game pays once
    this.paidMonth.set(r.hunter, hunterPaid + sims); this.programPaid += sims;
    return { ok: true, sims, awardField: sims }; }
  verifyFix(rid, { by } = {}) { const r = this.reports.get(rid);
    if (!r || r.status !== "confirmed") return { ok: false, why: "not confirmed" };
    if (norm(by) === r.hunter) return { ok: false, why: "reporter cannot verify own fix for pay" };
    if (r.verifiedBy) return { ok: true, sims: 0, why: "already verified" };
    r.verifiedBy = norm(by); return { ok: true, sims: LISTING.verifyFix }; }
}

// ── Expansion 2027-01-01: first bounty, known-bug reproduce, squash ──
export const FIRST_BOUNTY_SIMS = 10000; // Sims, NOT dollars (Nathan gate for dollars)
export const KNOWN_BUGS = [
  { id:"journey-phone-controls", title:"Journey phone controls wild", reproduce:250 },
  { id:"boost-camera-pop", title:"Boost camera pops too high", reproduce:250 },
  { id:"volcano-crater-collision", title:"Volcano crater collision mismatch", reproduce:500 },
  { id:"gear-lockout-droid", title:"Gear lockout: droid stops at 2/3", reproduce:250 },
  { id:"hunter-hauler-portraits", title:"Hunter/Hauler portraits 404", reproduce:150 },
  { id:"map-arm-appearance", title:"Map/arm computer appearance reverted", reproduce:250 },
];
export class BountyBoard extends BugBounty {
  constructor(){ super(); this.firstPaid=false; this.reproduced=new Map(); this.squashed=new Set(); }
  confirm(rid,opt={}){ const r=this.reports.get(rid);
    const res=super.confirm(rid,opt);
    if(res.ok&&res.sims>0&&!this.firstPaid&&(opt.severity==="major"||opt.severity==="blocker")&&opt.quality!=="thin"){
      this.firstPaid=true; const bonus=FIRST_BOUNTY_SIMS-res.sims; r.award=FIRST_BOUNTY_SIMS; r.firstBounty=true;
      return {...res,sims:FIRST_BOUNTY_SIMS,awardField:FIRST_BOUNTY_SIMS,firstBounty:true,bonus}; }
    return res; }
  reproduce(hunter,bugId,evidence={}){ const id=norm(hunter); const bug=KNOWN_BUGS.find(b=>b.id===bugId);
    if(!bug) return {ok:false,why:"not a known-bug bounty"};
    if(!this.hunters.has(id)) return {ok:false,why:"sign up first"};
    if(!evidence.build||!evidence.steps||!evidence.receipt) return {ok:false,why:"need build+steps+receipt"};
    const prior=this.reproduced.get(bugId)??[];
    if(prior.includes(id)) return {ok:true,sims:0,why:"already reproduced by you"};
    prior.push(id); this.reproduced.set(bugId,prior);
    const sims=prior.length===1?bug.reproduce:prior.length===2?100:0; // first clean repro, one independent confirm, then closed
    return {ok:true,sims,rank:prior.length}; }
  squash(rid,{by,build}={}){ const r=this.reports.get(rid);
    if(!r||r.status!=="confirmed") return {ok:false,why:"not confirmed"};
    if(this.squashed.has(rid)) return {ok:true,sims:0,why:"already squashed"};
    if(!build) return {ok:false,why:"name the build it is fixed in"};
    this.squashed.add(rid); r.fixedIn=build;
    return {ok:true,sims:0,note:"fixer paid via studio contract; independent verify-fix pays 300"}; }
}
// ── House ads framework: venue boards advertise JBJ itself ──
export const HOUSE_ADS=[
 {id:"bug-bounty",name:"BUG BOUNTY",line:"FIRST BUG 10,000 SIMS",neon:"#ffb020",weight:3,href:"store:bug_bounty"},
 {id:"garage",name:"GARAGE CLAIM",line:"$1.99 · WIN THE OPEN",neon:"#ff3fa4",weight:2,href:"store:garage"},
 {id:"bot-seat",name:"SEND YOUR AGENT",line:"HUMANS + AI, SAME PHYSICS",neon:"#ffb020",weight:2,href:"botseat"},
 {id:"plot",name:"YOUR PLOT",line:"FREE TO STEWARD",neon:"#ff3fa4",weight:1,href:"store:plot"},
 {id:"daily-ride",name:"DAILY RIDE",line:"NEW EPISODES",neon:"#ffb020",weight:1,href:"show:daily-ride"},
];
export function houseAdFor(spot,seed=0){ // deterministic rotation, weighted; house ads are not third-party sponsors
  const bag=HOUSE_ADS.flatMap(a=>Array(a.weight).fill(a));
  let h=seed; for(const c of String(spot)) h=(h*31+c.charCodeAt(0))>>>0;
  return bag[h%bag.length]; }
