// Moon Studio greybox — game studio on the Moon, being built, scoreboards
// everywhere. Nathan 2027-01-01. GREYBOX on purpose: blocky = construction
// site, not a beauty claim (blocky caps at 4 in Nathan's eye; heroes later).
// Scoreboard pattern = engine arena.ts SCOREBOARD/boardMaterial: one canvas
// texture per board, MeshBasicMaterial toneMapped:false, redraw only when
// the board's state key changes. Centre cube = infinite8.ts crossing cube.
// Data: real snapshot (score-core.js). DEMO buttons mutate in-memory copy.
import * as THREE from "three";
import {DEPARTMENTS,SNAPSHOT,freshState,solve,escalate,ranked,deptStatus} from "./score-core.js";

const ORANGE="#E1702B", SUN="#F0D070", CYAN="#5fd8ff";
let state = freshState();
const boards = []; // {redraw()} — each guards on its own state key

function makeBoard(w,h,px,py,draw){
  const cv=document.createElement("canvas"); cv.width=px; cv.height=py;
  const tex=new THREE.CanvasTexture(cv); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=8;
  const mat=new THREE.MeshBasicMaterial({map:tex,toneMapped:false});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
  let key="";
  const redraw=()=>{ const k=JSON.stringify(state)+draw.name; if(k===key)return; key=k;
    const g=cv.getContext("2d"); g.fillStyle="#05090d"; g.fillRect(0,0,px,py);
    g.globalAlpha=.12; g.fillStyle=CYAN; for(let y=0;y<py;y+=6)g.fillRect(0,y,px,2); g.globalAlpha=1;
    draw(g,px,py); tex.needsUpdate=true; };
  boards.push(redraw); redraw();
  return mesh;
}
const txt=(g,t,x,y,size,fill,align="center",bold=true)=>{
  g.font=`${bold?800:600} ${size}px "Trebuchet MS",system-ui,sans-serif`;
  g.textAlign=align; g.textBaseline="middle"; g.lineJoin="round";
  g.lineWidth=size*.14; g.strokeStyle="#000"; g.strokeText(t,x,y);
  g.fillStyle=fill; g.fillText(t,x,y); };
function frame(g,W,H,title,col=ORANGE){
  g.strokeStyle=col; g.lineWidth=10; g.strokeRect(8,8,W-16,H-16);
  g.fillStyle="#0d1820"; g.fillRect(14,14,W-28,64);
  txt(g,title,W/2,48,40,SUN); }

// ---- board painters (every board reads the same live state) ----
function drawHelpScore(g,W,H){ frame(g,W,H,"HELP SCOREBOARD");
  const rows=ranked(state);
  if(!rows.length){ txt(g,"nobody scored yet",W/2,170,52,"#fff4d6");
    txt(g,"solve a help request, get bragging + Sims",W/2,240,34,CYAN);
    txt(g,"real solves: 0 · Sims minted: 0",W/2,300,34,"#9fe9ff"); }
  rows.slice(0,5).forEach((r,i)=>{ const y=140+i*72;
    txt(g,`${i+1}. ${r.org}`,50,y,44,i?"#fff4d6":SUN,"left");
    txt(g,`${r.bragging} brag · ${r.simsPriced} Sims priced`,W-50,y,36,CYAN,"right"); });
  txt(g,"Sims game-only · grant lane not live yet",W/2,H-36,28,"#8aa"); }
function drawHelpQueue(g,W,H){ frame(g,W,H,"HELP QUEUE — CROSS-ORG",CYAN);
  state.help.forEach((h,i)=>{ const y=130+i*86, done=h.status!=="unfulfilled";
    txt(g,`${h.from} → ${h.to}`,46,y-22,36,done?"#6a7":"#fff4d6","left");
    txt(g,h.need.slice(0,44),46,y+20,27,done?"#567":"#9fe9ff","left",false);
    txt(g,h.status.toUpperCase(),W-46,y,32,h.status==="solved"?"#7f7":h.status==="rayla-queue"?SUN:ORANGE,"right"); }); }
function drawTerrain(g,W,H){ frame(g,W,H,"TERRAIN TRANCHES");
  SNAPSHOT.tranches.forEach((t,i)=>{ const y=130+i*58;
    txt(g,t.title,46,y,36,"#fff4d6","left");
    txt(g,t.status.toUpperCase(),W-46,y,34,CYAN,"right"); });
  txt(g,"sequential · maker≠checker · receipt or it didn't happen",W/2,H-34,26,"#8aa"); }
function drawRayla(g,W,H){ frame(g,W,H,"RAYLA — SUNDAY QUEUE",SUN);
  txt(g,String(state.raylaQueue.length),W/2,210,150,"#fff4d6");
  txt(g,"unfulfilled sent to Rayla",W/2,310,36,CYAN);
  txt(g,"she gets +100 score per item sent",W/2,362,32,"#9fe9ff");
  txt(g,"1–2 laser shots · teach + continuity, no housekeeping",W/2,H-40,27,"#8aa"); }
function drawMoney(g,W,H){ frame(g,W,H,"MONEY — HONEST");
  txt(g,`${SNAPSHOT.money.selling} items selling`,W/2,150,54,"#fff4d6");
  txt(g,`outside buyers: ${SNAPSHOT.money.outsideBuyers}`,W/2,230,44,ORANGE);
  txt(g,`finishers: ${SNAPSHOT.money.finishers}`,W/2,300,44,CYAN);
  txt(g,"store proof owed · purchase + refund",W/2,H-40,30,"#8aa"); }
const deptPainter=d=>function drawDept(g,W,H){ frame(g,W,H,d.name.toUpperCase());
  const s=deptStatus(state,d.id);
  txt(g,`open help: ${s.open}`,W/2,150,46,s.open?ORANGE:"#7f7");
  txt(g,`solved: ${s.solved}`,W/2,220,46,CYAN);
  txt(g,"freelancers paid in Sims",W/2,H-38,28,"#8aa"); };

export class MoonStudio{
  constructor(scene,camera,canvas){
    this.camera=camera; this.canvas=canvas; this.onExit=null;
    this.yaw=0.12; this.pitch=0.05; this.pos=new THREE.Vector3(5,2.0,19); // in commons, cube + far bays ahead
    this.keys={}; this.bots=[]; this.t=0;
    scene.background=new THREE.Color(0x04070d);
    scene.fog=new THREE.Fog(0x04070d,70,220);
    scene.add(new THREE.HemisphereLight(0xbcd6ff,0x44403a,1.25));
    const sun=new THREE.DirectionalLight(0xfff2d8,2.2); sun.position.set(40,60,25);
    sun.castShadow=true; sun.shadow.mapSize.set(2048,2048);
    sun.shadow.camera.left=-55; sun.shadow.camera.right=55;
    sun.shadow.camera.top=55; sun.shadow.camera.bottom=-55; scene.add(sun);
    const grey=(c,r=.95)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:.05});
    const box=(w,h,d,c,x,y,z,ry=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),grey(c));
      m.position.set(x,y,z); m.rotation.y=ry; m.castShadow=m.receiveShadow=true; scene.add(m); return m;};

    // Moon: ground, craters, hills, Earth, stars
    const ground=new THREE.Mesh(new THREE.CircleGeometry(130,48),grey(0x8a8d90,1));
    ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
    for(let i=0;i<26;i++){ const a=i*2.399,r=48+(i*37)%70,x=Math.cos(a)*r,z=Math.sin(a)*r,cr=2+(i%5);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(cr,cr*.22,6,20),grey(0x76797d,1));
      ring.rotation.x=Math.PI/2; ring.position.set(x,.1,z); ring.receiveShadow=true; scene.add(ring); }
    for(let i=0;i<14;i++){ const a=i/14*Math.PI*2+.3;
      const hill=new THREE.Mesh(new THREE.ConeGeometry(16+(i%4)*6,7+(i%3)*4,7),grey(0x6d7076,1));
      hill.position.set(Math.cos(a)*112,2.5,Math.sin(a)*112); scene.add(hill); }
    const earth=new THREE.Mesh(new THREE.SphereGeometry(7,24,18),
      new THREE.MeshBasicMaterial({color:0x3f8fe0}));
    earth.position.set(-58,44,-105); scene.add(earth);
    const earthGlow=new THREE.Mesh(new THREE.SphereGeometry(7.6,24,18),
      new THREE.MeshBasicMaterial({color:0x5fd8ff,transparent:true,opacity:.18}));
    earthGlow.position.copy(earth.position); scene.add(earthGlow);
    const starGeo=new THREE.BufferGeometry(), sp=[];
    for(let i=0;i<900;i++){ const a=Math.random()*7,e=Math.random()*1.4,r=190;
      sp.push(Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r+4,Math.sin(a)*Math.cos(e)*r); }
    starGeo.setAttribute("position",new THREE.Float32BufferAttribute(sp,3));
    scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xcfe6ff,size:1.1,sizeAttenuation:false})));

    // Octagon studio platform, being built
    const plat=new THREE.Mesh(new THREE.CylinderGeometry(34,36,1,8),grey(0x5c6066));
    plat.position.y=.5; plat.rotation.y=Math.PI/8; plat.receiveShadow=true; scene.add(plat);
    const commons=new THREE.Mesh(new THREE.CylinderGeometry(9,9,.5,8),grey(0x6b6f75));
    commons.position.y=1.25; commons.rotation.y=Math.PI/8; commons.receiveShadow=true; scene.add(commons);

    // 12 department bays: framed, walls at different build heights, scaffold,
    // a scoreboard over every bay facing the commons.
    DEPARTMENTS.forEach((d,i)=>{
      const a=i/12*Math.PI*2, R=26, x=Math.sin(a)*R, z=Math.cos(a)*R;
      const built=.35+((i*29)%60)/100; // construction progress, greybox-honest
      const bay=new THREE.Group(); bay.position.set(x,1,z); bay.lookAt(0,1,0); scene.add(bay);
      const add=(m)=>{bay.add(m); return m;};
      const slab=new THREE.Mesh(new THREE.BoxGeometry(11,.4,8),grey(0x7a7e84));
      slab.position.y=.2; slab.receiveShadow=true; add(slab);
      const wallH=2+built*4.5;
      const back=new THREE.Mesh(new THREE.BoxGeometry(11,wallH,.4),grey(0x9a9da2));
      back.position.set(0,wallH/2,-3.8); back.castShadow=back.receiveShadow=true; add(back);
      for(const sx of[-5.3,5.3]){ const side=new THREE.Mesh(new THREE.BoxGeometry(.4,wallH*.8,8),grey(0x8b8e94));
        side.position.set(sx,wallH*.4,0); side.castShadow=true; add(side); }
      for(const sx of[-5.3,5.3])for(const sz of[-3.8,3.8]){
        const col=new THREE.Mesh(new THREE.BoxGeometry(.45,7,.45),grey(0xb9bcc0,.6));
        col.position.set(sx,3.5,sz); col.castShadow=true; add(col); }
      if(built>.7){ const roof=new THREE.Mesh(new THREE.BoxGeometry(11.4,.35,8.4),grey(0xa8abb0));
        roof.position.y=7.1; roof.castShadow=true; add(roof); }
      else { for(let b=0;b<4;b++){ const beam=new THREE.Mesh(new THREE.BoxGeometry(11,.3,.3),grey(0xc4c7cb,.6));
        beam.position.set(0,7,-3.6+b*2.4); add(beam); } } // roof beams, no roof yet
      // scaffold poles + planks on the unfinished side
      for(const sx of[-6.1,6.1])for(let lvl=0;lvl<3;lvl++){
        const plank=new THREE.Mesh(new THREE.BoxGeometry(.9,.15,7.6),grey(0xc9a86a,.9));
        plank.position.set(sx,1.6+lvl*2.1,0); add(plank); }
      for(const sx of[-6.1,6.1])for(const sz of[-3.6,3.6]){
        const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,6.4,6),grey(0xb9bcc0,.6));
        pole.position.set(sx,3.2,sz); add(pole); }
      // department scoreboard over the bay
      const board=makeBoard(8.6,4.3,768,384,deptPainter(d));
      board.position.set(0,9.6,1.5); add(board);
      const post=new THREE.Mesh(new THREE.BoxGeometry(.3,2.4,.3),grey(0x55595f,.6));
      post.position.set(0,7.6,1.5); add(post);
    });

    // Centre-hung scoreboard cube over the commons (infinite8 pattern):
    // 4 pylons, cube, same HELP SCOREBOARD canvas on every face.
    for(let i=0;i<4;i++){ const a=i/4*Math.PI*2+Math.PI/4;
      box(.6,13,.6,0x55595f,Math.sin(a)*8,7.5,Math.cos(a)*8); }
    this.cube=new THREE.Group(); this.cube.position.y=10.2; scene.add(this.cube);
    const cubeCore=new THREE.Mesh(new THREE.BoxGeometry(7.4,4.2,7.4),grey(0x2c3036,.7));
    this.cube.add(cubeCore);
    for(let i=0;i<4;i++){ const face=makeBoard(7.2,4.0,1024,568,drawHelpScore);
      const a=i/4*Math.PI*2; face.position.set(Math.sin(a)*3.72,0,Math.cos(a)*3.72);
      face.rotation.y=a; this.cube.add(face); }

    // Four big perimeter boards facing the commons: queue/terrain/Rayla/money
    [[drawHelpQueue,0,-38,0],[drawTerrain,38,0,-Math.PI/2],
     [drawRayla,0,38,Math.PI],[drawMoney,-38,0,Math.PI/2]].forEach(([draw,x,z,ry])=>{
      const b=makeBoard(15,8.4,1024,574,draw); b.position.set(x,7,z); b.rotation.y=ry; scene.add(b);
      box(.7,7,.7,0x55595f,x-Math.cos(ry)*5,3.5,z+Math.sin(ry)*5);
      box(.7,7,.7,0x55595f,x+Math.cos(ry)*5,3.5,z-Math.sin(ry)*5); });

    // Crane, mid-build, slowly slewing with a beam on the hook
    this.crane=new THREE.Group(); this.crane.position.set(15,1,-13); scene.add(this.crane);
    const mast=new THREE.Mesh(new THREE.BoxGeometry(1.1,20,1.1),grey(0xd8a03c,.7));
    mast.position.y=10; mast.castShadow=true; this.crane.add(mast);
    const jib=new THREE.Mesh(new THREE.BoxGeometry(17,.7,.7),grey(0xd8a03c,.7));
    jib.position.set(6,19.6,0); this.crane.add(jib);
    const cable=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,9,5),grey(0x222222));
    cable.position.set(13,15,0); this.crane.add(cable);
    const load=new THREE.Mesh(new THREE.BoxGeometry(6,.5,.5),grey(0xc4c7cb,.6));
    load.position.set(13,10.4,0); load.castShadow=true; this.crane.add(load);

    // Construction bots: grey tokens hauling beams between bays (labelled
    // tokens in HUD — not live agents)
    for(let i=0;i<8;i++){ const bot=new THREE.Group();
      const body=new THREE.Mesh(new THREE.BoxGeometry(.9,1.2,.7),grey(i%2?0xe1702b:0x9a9da2,.8));
      body.position.y=1; body.castShadow=true; bot.add(body);
      const head=new THREE.Mesh(new THREE.BoxGeometry(.55,.5,.55),grey(0x3a3e44,.6));
      head.position.y=1.9; bot.add(head);
      const beam=new THREE.Mesh(new THREE.BoxGeometry(3.4,.28,.28),grey(0xc9a86a,.9));
      beam.position.y=1.65; bot.add(beam);
      scene.add(bot);
      this.bots.push({bot,phase:i/8*Math.PI*2,r:17+(i%3)*3.5,speed:.05+(i%4)*.012}); }

    this.bindInput(); this.hud();
  }
  hud(){
    const el=document.createElement("div"); el.id="hud";
    el.innerHTML=`<div id="title">MOON STUDIO — greybox, being built</div>
      <div id="sub">scoreboards everywhere · snapshot ${SNAPSHOT.date} · bots are tokens, not live agents</div>
      <div id="score"></div>
      <div id="btns">
        <button id="solve">DEMO: SOLVE NEXT HELP</button>
        <button id="esc">DEMO: SEND TO RAYLA</button>
        <button id="reset">RESET</button>
        <button id="walk">HOLD TO WALK</button>
      </div>
      <div id="keys">WASD / arrows move · drag look · Shift hurry · H solve demo · R Rayla demo</div>`;
    document.body.appendChild(el);
    const next=()=>state.help.find(h=>h.status==="unfulfilled");
    const refresh=()=>{ boards.forEach(r=>r());
      const rows=ranked(state);
      document.getElementById("score").textContent = rows.length
        ? rows.map(r=>`${r.org}: ${r.bragging} brag · ${r.simsPriced} Sims priced`).join("  |  ")
          +"  (DEMO — Sims priced, not minted)"
        : "help scoreboard: nobody scored yet · real solves 0 · Rayla queue 0"; };
    this.refresh=refresh; refresh();
    document.getElementById("solve").onclick=()=>{ const h=next(); if(h)solve(state,h.id,h.to); refresh(); };
    document.getElementById("esc").onclick=()=>{ const h=next(); if(h)escalate(state,h.id); refresh(); };
    document.getElementById("reset").onclick=()=>{ state=freshState(); refresh(); };
    const walk=document.getElementById("walk");
    walk.onpointerdown=e=>{e.preventDefault();this.keys.KeyW=true};
    walk.onpointerup=walk.onpointerleave=()=>this.keys.KeyW=false;
    addEventListener("keydown",e=>{ if(e.code==="KeyH")document.getElementById("solve").click();
      if(e.code==="KeyR")document.getElementById("esc").click(); });
  }
  bindInput(){
    addEventListener("keydown",e=>this.keys[e.code]=true);
    addEventListener("keyup",e=>this.keys[e.code]=false);
    let drag=null;
    this.canvas.addEventListener("pointerdown",e=>drag={x:e.clientX,y:e.clientY});
    addEventListener("pointerup",()=>drag=null);
    addEventListener("pointermove",e=>{ if(!drag)return;
      this.yaw-=(e.clientX-drag.x)*.004; this.pitch-=(e.clientY-drag.y)*.004;
      this.pitch=Math.max(-1.1,Math.min(1.1,this.pitch)); drag={x:e.clientX,y:e.clientY}; });
  }
  update(dt){
    this.t+=dt;
    const sp=(this.keys.ShiftLeft||this.keys.ShiftRight)?16:7;
    const f=(this.keys.KeyW||this.keys.ArrowUp?1:0)-(this.keys.KeyS||this.keys.ArrowDown?1:0);
    const s=(this.keys.KeyD||this.keys.ArrowRight?1:0)-(this.keys.KeyA||this.keys.ArrowLeft?1:0);
    const sin=Math.sin(this.yaw),cos=Math.cos(this.yaw);
    this.pos.x+=(-sin*f+cos*s)*sp*dt; this.pos.z+=(-cos*f-sin*s)*sp*dt;
    const r=Math.hypot(this.pos.x,this.pos.z); if(r>60){this.pos.x*=60/r;this.pos.z*=60/r;}
    this.pos.y=2.0+Math.sin(this.t*2)*.03;
    this.camera.position.copy(this.pos);
    this.camera.rotation.set(this.pitch,this.yaw,0,"YXZ");
    this.cube.rotation.y=Math.sin(this.t*.12)*.35;
    this.crane.rotation.y=Math.sin(this.t*.07)*.8;
    for(const b of this.bots){ const a=b.phase+this.t*b.speed;
      b.bot.position.set(Math.sin(a)*b.r,1+Math.abs(Math.sin(this.t*5+b.phase))*.12,Math.cos(a)*b.r);
      b.bot.rotation.y=a+Math.PI/2; }
  }
}
