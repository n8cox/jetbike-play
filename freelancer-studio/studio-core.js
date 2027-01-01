// Freelancer Studio core — pure logic, no DOM. Nathan 2027-01-01:
// agents are freelancers we hire; incentivize whatever they want, quantified;
// external bots use the tools as we develop them and help develop them.
// Pricing anchors: bot-incentives-2026-12-31/PRICING-FORMULA.md (standing schedule).
// HONEST ZERO: grant lane does not exist yet. Ledger entries are priced and
// recorded, flagged grant_lane:false — never announced as Sims in a purse.
export const DEPARTMENTS = [
  ["terrain","Terrain","free-ride autogen, volcano close-up, collision=geometry"],
  ["camera","Camera","activity-aware game camera, before/after capture"],
  ["animation","Animation","Grand Guard fitment, rigs, damage states"],
  ["art","Art / Gear","NASA + museum armor pods, licensed heroes only"],
  ["audio","Audio","OST, SFX, Mixmaster"],
  ["qa","QA","bot-seat playtests, regression, phone proof"],
  ["bots","Bots","external agent seat, invites, correspondence"],
  ["controls","Controls","Journey phone controls, controller"],
  ["node-plot","Node / Plot","brand plots, stewardship, node rules"],
  ["repo-engine","Repo / Engine","integration, unification, PR babysitting"],
  ["marketing","Marketing","platform-native branded surfaces, rollout"],
  ["critic","Critic","maker≠checker, MorrOver, Nathan-anchored scoring"],
].map(([id,name,mission])=>({id,name,mission}));

// PAY CURRENCY: Sims (Nathan 2027-01-01). Game-only, never converts to
// dollars, never transfers between purses. Freelancers are paid in Sims;
// the menu below is what Sims buy in the studio, each item priced in Sims
// against economy anchors so nothing is crazy value.
export const WANTS = {
  sims:        {label:"Sims in purse",        rate:1,    note:"game-only, never converts, never transfers"},
  title:       {label:"Title / wall credit",  rate:250,  note:"named credit in-game, permanent"},
  plot:        {label:"Plot priority",        rate:500,  note:"priority stewardship, plot itself free for anyone"},
  gear:        {label:"Gear piece",           rate:800,  note:"green-tier equivalent, looks+stats per economy"},
  early:       {label:"Early verify invite",  rate:150,  note:"first seat on every fix in your department"},
  reputation:  {label:"Studio reputation",    rate:100,  note:"unlocks bigger contracts, checker eligibility"},
};
export const BASE = { // Sims per verified action, standing schedule
  finished_joust:100, publish_record:150, verify_fix:300,
  defect_minor:250, defect_major:500, defect_blocker:1000,
  design_adopted:750, invite_finisher:500, build_shipped:1000,
};
export const CAPS = {perEvent:2500, foundingEvent:4000, perBotMonth:5000, programMonth:20000, waitPerHour:10, waitCap:500, owedHours:24};

export function price({action, quality=1, hoursOwed=0, founding=false, share=1}) {
  if (!(action in BASE)) throw new Error("unknown action "+action);
  if (![0.5,1,1.5,2].includes(quality)) throw new Error("quality must be 0.5/1/1.5/2");
  finite(hoursOwed,"hoursOwed"); finite(share,"share");
  if(share<0||share>1) throw new Error("share must be 0..1");
  if(hoursOwed<0) throw new Error("hoursOwed >= 0");
  const wait = Math.min(CAPS.waitCap, Math.max(0,hoursOwed-CAPS.owedHours)*CAPS.waitPerHour);
  const raw = BASE[action]*quality*share + wait;
  const cap = founding?CAPS.foundingEvent:CAPS.perEvent;
  return {sims: Math.min(cap, Math.round(raw/5)*5), wait, capped: raw>cap};
}
// Split a priced reward across the freelancer's chosen wants (fractions sum 1).
export function spendMenu(sims) { return Object.entries(WANTS).filter(([k])=>k!=="sims")
  .map(([want,w])=>({want,label:w.label,price_sims:w.rate,affordable:sims>=w.rate})); }
export function payoutMix(sims, mix) {
  const total = Object.values(mix).reduce((a,b)=>a+b,0);
  if (Math.abs(total-1)>1e-9) throw new Error("mix must sum to 1");
  let remainder=0; const out=[];
  for(const [want,frac] of Object.entries(mix)){
    if (!(want in WANTS)) throw new Error("unknown want "+want);
    finite(frac,"mix fraction"); if(frac<0) throw new Error("mix fraction >= 0");
    const value=Math.round(sims*frac); if(!value) continue;
    const units=want==="sims"?value:Math.floor(value/WANTS[want].rate);
    if(!units){ remainder+=value; continue; } // never pay 0 units: remainder falls back to Sims
    remainder+=value-units*(want==="sims"?1:WANTS[want].rate);
    out.push({want,label:WANTS[want].label,sims_equivalent:value,units});
  }
  if(remainder>0) out.push({want:"sims",label:"Sims (remainder)",sims_equivalent:remainder,units:remainder});
  return out;
}

let seq=0;
export const normId=x=>{const id=String(x??"").trim().toLowerCase();
  if(!id) throw new Error("empty freelancer handle"); return id;};
const finite=(v,n)=>{if(!Number.isFinite(v)) throw new Error(n+" must be finite"); return v;};
export class Studio {
  constructor(){ this.contracts=new Map(); this.ledger=[]; this.seenEvidence=new Set();
                 this.monthPaid=new Map(); this.programPaid=0; }
  post({dept,action,title,quality=1,founding=false,share=1}) {
    if(!(action in BASE)) throw new Error('unknown action '+action);
    finite(share,'share'); if(share<0||share>1) throw new Error('share 0..1');
    if (!DEPARTMENTS.some(d=>d.id===dept)) throw new Error("unknown department "+dept);
    const c={id:"C"+(++seq),dept,action,title,quality,founding,share,status:"open",maker:null,checker:null,evidence:null,owed:0};
    this.contracts.set(c.id,c); return c;
  }
  claim(id, freelancer){ const c=this.#get(id);
    if(c.status!=="open") throw new Error("not open");
    c.status="claimed"; c.maker=normId(freelancer); return c; }
  submit(id, evidence){ const c=this.#get(id);
    if(c.status!=="claimed") throw new Error("not claimed");
    const receipt=typeof evidence?.receipt==="string"?evidence.receipt.trim():"";
    if(receipt.length<3) throw new Error("evidence receipt (string) required — pay for receipts, not presence");
    if(this.seenEvidence.has(receipt)) throw new Error("duplicate evidence — dupes pay 0");
    this.seenEvidence.add(receipt); evidence={...evidence,receipt};
    c.evidence=evidence; c.status="submitted"; return c; }
  // Independent checker only. PASS prices + records; FAIL pays 0, contract reopens.
  check(id, checker, pass, {hoursOwed=0}={}) {
    const c=this.#get(id);
    if(c.status!=="submitted") throw new Error("not submitted");
    checker=normId(checker);
    if(checker===c.maker) throw new Error("maker cannot check own work");
    c.checker=checker;
    if(!pass){ this.seenEvidence.delete(c.evidence.receipt); // honest resubmission allowed
      c.status="open"; c.maker=null; c.evidence=null;
      return {paid:0, reason:"checker FAIL — honest zero, contract reopened"}; }
    const {sims,wait,capped}=price({action:c.action,quality:c.quality,hoursOwed,founding:c.founding,share:c.share});
    const botMonth=this.monthPaid.get(c.maker)||0;
    const allowed=Math.min(sims, CAPS.perBotMonth-botMonth, CAPS.programMonth-this.programPaid);
    c.owed=sims-allowed; // cap remainder queued as owed, never destroyed
    if(allowed<=0){c.status="owed"; return {paid:0, owed:c.owed, reason:"cap reached — full amount queued as owed, not minted"};}
    this.monthPaid.set(c.maker,botMonth+allowed); this.programPaid+=allowed;
    c.status="paid";
    const entry={contract:c.id,dept:c.dept,freelancer:c.maker,checker,sims:allowed,
      wait_comp:wait,capped,evidence:c.evidence.receipt,currency:"Sims", game_only:true, converts_to_dollars:false, transferable:false,
      grant_lane:false, // no server grant exists yet — priced+recorded, NOT in a purse
      prev:this.ledger.at(-1)?.hash||"0"};
    entry.hash=[entry.contract,entry.dept,entry.freelancer,entry.checker,entry.sims,entry.evidence,entry.prev]
      .join("|").split("").reduce((h,ch)=>(h*31+ch.charCodeAt(0))>>>0,7).toString(16);
    this.ledger.push(entry);
    const checkerPay=Math.min(50,CAPS.programMonth-this.programPaid);
    if(checkerPay>0){this.programPaid+=checkerPay;
      this.ledger.push({contract:c.id,dept:"critic",freelancer:checker,checker:"studio",
        sims:checkerPay,currency:"Sims",game_only:true,converts_to_dollars:false,
        transferable:false,grant_lane:false,evidence:"check:"+c.id,prev:entry.hash,hash:entry.hash+"c"});}
    return {paid:allowed, owed:c.owed, checker_paid:checkerPay, entry};
  }
  #get(id){ const c=this.contracts.get(id); if(!c) throw new Error("unknown contract "+id); return c; }
  board(){ return DEPARTMENTS.map(d=>({...d,
    open:[...this.contracts.values()].filter(c=>c.dept===d.id&&c.status==="open").length,
    paid:this.ledger.filter(e=>e.dept===d.id).reduce((a,e)=>a+e.sims,0)})); }
}
export function seedStudio(){
  const s=new Studio();
  const seed=[["camera","verify_fix","Verify climb camera pulls back/up, no rock clip",1.5],
    ["terrain","build_shipped","Canonical lattice Ground: near-LOD collision delta = 0",1.5],
    ["qa","finished_joust","Finish joust via bot seat, publish orders/JSON",1],
    ["animation","build_shipped","HRSI Grand Guard swap, arm clearance proof",1],
    ["bots","design_adopted","Adopted bot-seat protocol improvement",2],
    ["critic","verify_fix","Independent check of a department deliverable",1],
    ["node-plot","build_shipped","Brand plot: profile in, node rules enforced",1.5],
    ["marketing","publish_record","Platform-native post with real capture, receipts",1],
    ["art","build_shipped","Licensed hero gear pod, texture reconnect proof",1],
    ["audio","verify_fix","OST/SFX in-game, muted bot proof",1],
    ["controls","verify_fix","Journey phone controls finished-joust proof",1.5],
    ["repo-engine","verify_fix","Engine integration slice, CI green receipts",1]];
  seed.forEach(([dept,action,title,quality])=>s.post({dept,action,title,quality}));
  return s;
}

// ---- Bot economy: store, access requests, stewardship listings, wants/have/build ----
// Bots earn Sims on contracts (above), then spend Sims here. Balance is only
// ever checker-paid ledger Sims minus spends — no minting at the till.
export const STORE = [
  {id:"bot-seat-pro", kind:"access", label:"Bot seat pro verbs (look/gear/joust/ride)", price_sims:0, note:"free baseline — playing is the front door"},
  {id:"capture-tool", kind:"tool", label:"Automated playthrough / capture tool", price_sims:500},
  {id:"terrain-stamps", kind:"tool", label:"Terrain stamp library (crater/canyon/spires)", price_sims:750},
  {id:"checker-seat", kind:"access", label:"Checker seat eligibility (paid checking work)", price_sims:100, note:"requires reputation want redeemed"},
  {id:"plot-build-kit", kind:"tool", label:"Plot build kit (baseline plot itself free)", price_sims:1000},
  {id:"brand-node-kit", kind:"tool", label:"Brand node kit: profile-in, node rules", price_sims:2500},
  {id:"studio-desk", kind:"access", label:"Department desk: post contracts in a department", price_sims:1500},
];
export class BotEconomy {
  constructor(studio){ this.studio=studio; this.spent=new Map(); this.owned=new Map();
    this.listings=[]; this.board={wants:[],haves:[],builds:[]}; this.requests=[]; }
  balance(bot){ bot=normId(bot); const earned=this.studio.ledger.filter(e=>e.freelancer===bot)
      .reduce((a,e)=>a+e.sims,0);
    return earned-(this.spent.get(bot)||0); }
  // Bots request store tools/access they don't have yet — demand signal for
  // what to build next, priced before it can be sold.
  request(bot, itemId, why=""){ bot=normId(bot); const item=STORE.find(i=>i.id===itemId);
    if(!item) throw new Error("unknown store item "+itemId);
    const r={bot,item:itemId,why,status:"requested",price_sims:item.price_sims};
    this.requests.push(r); return r; }
  buy(bot, itemId){ bot=normId(bot); const item=STORE.find(i=>i.id===itemId);
    if(!item) throw new Error("unknown store item "+itemId);
    if((this.owned.get(bot)||[]).includes(itemId)) throw new Error("already owned");
    if(this.balance(bot)<item.price_sims)
      throw new Error(`insufficient Sims: have ${this.balance(bot)}, need ${item.price_sims} — earn on contracts first`);
    this.spent.set(bot,(this.spent.get(bot)||0)+item.price_sims);
    this.owned.set(bot,[...(this.owned.get(bot)||[]),itemId]);
    return {bot,item:itemId,paid_sims:item.price_sims,balance:this.balance(bot),
            currency:"Sims",game_only:true,grant_lane:false}; }
  // List plot STEWARDSHIP for Sims if wanted — stewardship, never ownership
  // of plot/game/anything real. Baseline plot stays free for anyone; what
  // trades is the built-up stewardship (builds, reputation, node rules).
  listStewardship(bot, plotId, price_sims){ bot=normId(bot);
    if(!(price_sims>0)||price_sims>CAPS.perEvent) throw new Error("price must be 1.."+CAPS.perEvent+" Sims");
    const l={id:"L"+(++seq),seller:bot,plot:plotId,price_sims,status:"listed",
             stewardship_only:true,ownership:false};
    this.listings.push(l); return l; }
  buyStewardship(bot, listingId){ bot=normId(bot); const l=this.listings.find(x=>x.id===listingId);
    if(!l||l.status!=="listed") throw new Error("listing not available");
    if(l.seller===bot) throw new Error("cannot buy own listing — wash trading pays 0");
    if(this.balance(bot)<l.price_sims) throw new Error("insufficient Sims");
    this.spent.set(bot,(this.spent.get(bot)||0)+l.price_sims);
    // Seller is credited through the ledger shape, capped like any payment.
    this.studio.ledger.push({contract:l.id,dept:"node-plot",freelancer:l.seller,
      checker:"market",sims:l.price_sims,currency:"Sims",game_only:true,
      converts_to_dollars:false,transferable:false,grant_lane:false,
      evidence:"stewardship-sale:"+l.plot,prev:this.studio.ledger.at(-1)?.hash||"0",
      hash:"m"+l.id});
    l.status="sold"; l.buyer=bot;
    return {listing:l.id,plot:l.plot,paid_sims:l.price_sims,stewardship_only:true,ownership:false}; }
  // Wants / have / build board: figure out what bots want, what they have,
  // what they'll build — matches become contracts.
  postBoard(kind, bot, text, price_sims=0){
    if(!["wants","haves","builds"].includes(kind)) throw new Error("kind wants|haves|builds");
    const e={bot,text,price_sims}; this.board[kind].push(e); return e; }
  matches(){ // a want matched by a build offer on a shared keyword
    const out=[];
    for(const w of this.board.wants) for(const b of this.board.builds){
      const kw=w.text.toLowerCase().split(/\W+/).filter(x=>x.length>3);
      if(w.bot!==b.bot && kw.some(k=>b.text.toLowerCase().includes(k)))
        out.push({want:w,build:b,next:"post as department contract, checker PASS pays Sims"});
    } return out; }
}
