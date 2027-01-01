// Moon Studio scoreboard core — pure logic, no DOM.
// Nathan 2027-01-01: "scoreboards everywhere... showing. That should work
// in the game already. We got all kinds of scoreboards working in the game."
// Pattern reused from engine arena.ts SCOREBOARD: one canvas per board,
// redrawn only when state changes (see studio.js makeBoard).
// Data snapshot: automation/continuous-agents/state.json + SCOREBOARD.md
// at 2027-01-01 ~05:53 EST. Real solves 0, Rayla queue 0, Sims minted 0
// (grant_lane:false — priced/recorded, never announced as in a purse).
// DEMO actions in the preview mutate only this in-memory copy, labelled DEMO.
export const DEPARTMENTS = [
  ["terrain","Terrain"],["camera","Camera"],["animation","Animation"],
  ["art","Art / Gear"],["audio","Audio"],["qa","QA"],["bots","Bots"],
  ["controls","Controls"],["node-plot","Node / Plot"],
  ["repo-engine","Repo / Engine"],["marketing","Marketing"],["critic","Critic"],
].map(([id,name])=>({id,name}));

export const SNAPSHOT = {
  date: "2027-01-01 05:53 EST",
  help: [
    {id:"help-e0bd86dc",from:"terrain",to:"camera",need:"Framed rider-camera captures per terrain feature"},
    {id:"help-f3d60968",from:"terrain",to:"critic-qa",need:"Phone fps + traversal metrics (fps honest 0)"},
    {id:"help-0f42f450",from:"terrain",to:"repo-engine",need:"Mode registry + bot-seat terrain calls"},
    {id:"help-d127e5f9",from:"camera",to:"terrain",need:"Climb ground truth for activity camera"},
  ],
  tranches: ["T1 lattice Ground","T2 ring/phone","T3 traversal","T4 erosion/biome","T5 capture/device","T6 Rayla packet"]
    .map((t,i)=>({id:"terrain-t"+(i+1),title:t,status:"ready"})),
  money: {selling:15, outsideBuyers:0, finishers:"unmeasured"},
};

export function freshState(){
  return { help: SNAPSHOT.help.map(h=>({...h,status:"unfulfilled"})),
           scores:{}, raylaQueue:[], demoActions:0 };
}
// Solver gets bragging + priced Sims (base 100 + difficulty bonus cap +100),
// only cross-org, only once per item (anti-farm, mirrors schedule.py).
export function solve(state, helpId, solverOrg){
  const h = state.help.find(x=>x.id===helpId);
  if(!h) return {ok:false,why:"unknown help id"};
  if(h.status!=="unfulfilled") return {ok:false,why:"already "+h.status+" (duplicate refused)"};
  if(solverOrg===h.from) return {ok:false,why:"same-org help refused"};
  const points = 100 + Math.min(100, 25*state.demoActions);
  h.status="solved"; h.solvedBy=solverOrg;
  const s = state.scores[solverOrg] ??= {org:solverOrg,bragging:0,simsPriced:0,solves:0};
  s.bragging+=points; s.simsPriced+=points; s.solves+=1;
  state.demoActions+=1;
  return {ok:true,points,solver:solverOrg};
}
// Unfulfilled sent to Rayla Sunday queue: Rayla gets +100, once per item.
export function escalate(state, helpId){
  const h = state.help.find(x=>x.id===helpId);
  if(!h) return {ok:false,why:"unknown help id"};
  if(h.status!=="unfulfilled") return {ok:false,why:"already "+h.status};
  if(state.raylaQueue.includes(helpId)) return {ok:false,why:"already queued (idempotent)"};
  h.status="rayla-queue"; state.raylaQueue.push(helpId);
  const s = state.scores["rayla"] ??= {org:"rayla",bragging:0,simsPriced:0,solves:0};
  s.bragging+=100;
  state.demoActions+=1;
  return {ok:true,points:100,solver:"rayla"};
}
export function ranked(state){
  return Object.values(state.scores).sort((a,b)=>b.bragging-a.bragging);
}
const ALIAS={"critic-qa":["critic","qa"]}; // help addressed to critic-qa shows on both boards
export function deptStatus(state, deptId){
  const match=o=>o===deptId||(ALIAS[o]||[]).includes(deptId);
  const open = state.help.filter(h=>h.status==="unfulfilled"&&(match(h.from)||match(h.to))).length;
  const solved = state.help.filter(h=>h.status==="solved"&&h.solvedBy===deptId).length;
  return {open, solved};
}
