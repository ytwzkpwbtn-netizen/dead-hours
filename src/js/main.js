/* ---------- input dispatch ---------- */
function onDown(p){
  if(PORTRAIT)return;
  if(state==='night'&&N){
    if(hitBtn(p))return;
    if(!N.paused&&p.y>54){N.aimP=p;p.role='aim';N.tapBuf=.22;}
    return;}
  if(state==='prep'){prepDown(p);return;}
  hitBtn(p);
}
function onUp(p){if(p.role==='aim'&&N&&N.aimP===p)N.aimP=null;}

/* ---------- menu / help / end screens ---------- */
function fakeZ(t,x){const y=rnd(LANE_T+4,LANE_B-4),D=ZT[t];return{t,x,y,s:SY(y),hp:1,max:1,sp:D.sp*rnd(.8,1.1)*.8,run:false,weap:null,col:shade(D.col,ri(-14,14)),cl:ri(0,5),dec:[[0,-12,3]],hair:'#2b2418',ph:Math.random()*6,hit:0,stuck:0};}
const MZ=[];for(let i=0;i<7;i++)MZ.push(fakeZ(pick(['normal','normal','runner','fat','dog']),rnd(-300,400)));
function drawMenuScene(tm,dt){
  drawNightBG(tm);const bx=NB_X();
  for(const z of MZ){z.x+=z.sp*dt;z.ph+=dt*(2+z.sp*.11);if(z.x>bx-30-(z.y%12)){z.x=-rnd(60,300);z.y=rnd(LANE_T+4,LANE_B-4);z.s=SY(z.y);}}
  MZ.slice().sort((a,b)=>a.y-b.y).forEach(z=>drawZombie(z,tm));
  drawBarricade(bx,214,362,.8);
  drawSurvivor(bx+44,PY,SY(PY),YOU,Math.PI+Math.sin(tm*.7)*.06,'rifle',tm);
  drawSurvivor(bx+104,298,SY(298),{sk:2,jk:1,pn:1,hair:'#5a3a1e'},Math.PI+.05,'shotgun',tm);
  const g=ctx.createLinearGradient(0,0,VW*.7,0);g.addColorStop(0,'rgba(4,6,12,.85)');g.addColorStop(1,'rgba(4,6,12,0)');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);
}
function renderMenu(tm,dt){
  btns=[];drawMenuScene(tm,dt);
  TS('DEAD',PADL+6,78,66,C.txt);TS('HOURS',PADL+6,138,66,C.red);
  T('30 days. One road. The last boats leave from Harbor City.',PADL+8,176,14,C.dim,'left','normal');
  let y=206;
  if(hasSave&&G&&G.alive){btn(PADL+6,y,230,50,'Continue',()=>{G.ui=null;setState('day');},{sz:20,c1:'#5a3a22',c2:'#3d2716',line:C.amber,tc:C.amber,sub:G.town.n+' · day '+G.day});y+=58;}
  btn(PADL+6,y,230,hasSave?40:50,'New run',()=>newGame(),{sz:hasSave?15:20,sub:hasSave?'erases your current run':''});y+=hasSave?50:58;
  btn(PADL+6,y,110,36,'How to play',()=>setState('help'),{sz:13});
  btn(PADL+126,y,110,36,M.mute?'Sound: off':'Sound: on',()=>{M.mute=!M.mute;persist();},{sz:13});
  T('Runs: '+M.runs+'   Escaped: '+M.wins+'   v'+VERSION,PADL+8,VH-14,11,C.dim,'left','normal');
}
function renderHelp(){
  btns=[];ctx.fillStyle='#12171a';ctx.fillRect(0,0,VW,VH);
  TS('HOW TO PLAY',VW/2,30,28,C.amber,'center');
  const L=[['THE GOAL','Reach Harbor City before day '+DAYS_LIMIT+' ends. Between towns you travel by road, which costs days and the same number of supplies.'],
    ['DAYS','You get 12 hours. Every building has a set search time, and bigger buildings take longer. Loot is random: supplies for the road, weapons, survivors, traps. Weapons get better the further you travel. Repair the barricade in 1 hour blocks.'],
    ['PREPARE','Give weapons to your survivors, then lay bear traps, land mines and gas cylinders on the road. Shoot a gas cylinder to blow it up.'],
    ['NIGHTS','Touch and hold to aim and fire. Automatic weapons keep firing while held. Pistols, shotguns and rifles need a tap per shot. Headshots do far more. Armored zombies shrug off body shots. Zombies with weapons can kill your survivors. If the barricade falls, the run is over.']];
  let y=62;const w=VW-PADL-PADR-20;
  L.forEach(r=>{T(r[0],PADL+10,y,13,C.amber);y+=17;wrap(r[1],w,13).forEach(l=>{T(l,PADL+10,y,13,C.txt,'left','normal');y+=16;});y+=9;});
  btn(VW/2-70,VH-48,140,38,'Back',()=>setState('menu'),{sz:15});
}
function renderOver(){
  btns=[];const g=ctx.createLinearGradient(0,0,0,VH);g.addColorStop(0,'#2a100e');g.addColorStop(1,'#0a0606');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);
  TS(G.reason==='late'?'TOO LATE':'OVERRUN',VW/2,70,56,C.red,'center');
  T(G.reason==='late'?'The last boat left without you.':G.reason==='overrun'?'The barricade fell and the dead poured in.':'Run ended.',VW/2,116,17,C.txt,'center','normal');
  const rows=[['Reached',G.town.n+', day '+G.day],['Zombies put to rest',String(G.kills)],['Survivors rescued',String(G.rescued)],['Nights survived',String(G.nightsWon)]];
  rows.forEach((r,i)=>{T(r[0],VW/2-120,160+i*28,15,C.dim,'left','normal');T(r[1],VW/2+120,160+i*28,16,C.txt,'right');});
  btn(VW/2-110,VH-96,220,48,'New run',()=>newGame(),{sz:19,c1:'#5a3a22',c2:'#3d2716',line:C.amber,tc:C.amber});
  btn(VW/2-110,VH-44,220,34,'Menu',()=>setState('menu'),{sz:14});
}
function renderWin(){
  btns=[];const g=ctx.createLinearGradient(0,0,0,VH);g.addColorStop(0,'#2a3a5a');g.addColorStop(.55,'#e0925a');g.addColorStop(1,'#1a1412');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);
  ctx.fillStyle='#ffd88a';ctx.beginPath();ctx.arc(VW*.7,215,50,0,7);ctx.fill();ctx.fillStyle='#17222d';ctx.fillRect(0,236,VW,VH);
  ctx.fillStyle='#10161c';rr(VW*.58,200,150,34,6);ctx.fill();ctx.fillRect(VW*.64,172,5,30);
  TS('ESCAPED',VW/2,60,56,C.amber,'center');T('The boats pull away at first light.',VW/2,104,18,C.txt,'center','normal');
  T('Zombies put to rest: '+G.kills+'    Survivors with you: '+G.crew.length+'    Nights: '+G.nightsWon,VW/2,134,15,C.txt,'center','normal');
  btn(VW/2-110,VH-96,220,48,'New run',()=>newGame(),{sz:19,c1:'#5a3a22',c2:'#3d2716',line:C.amber,tc:C.amber});
  btn(VW/2-110,VH-44,220,34,'Menu',()=>setState('menu'),{sz:14});
}
function renderRotate(){
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#0e1114';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.setTransform(DPR,0,0,DPR,0,0);const W=window.innerWidth,H=window.innerHeight;
  ctx.strokeStyle=C.amber;ctx.lineWidth=4;rr(W/2-30,H/2-62,60,96,10);ctx.stroke();ctx.fillStyle=C.amber;ctx.fillRect(W/2-8,H/2+22,16,4);
  ctx.font='bold 22px '+FONT;ctx.textAlign='center';ctx.fillStyle=C.txt;ctx.fillText('Rotate your phone',W/2,H/2+78);
  ctx.font='14px '+FONT;ctx.fillStyle=C.dim;ctx.fillText('Dead Hours is played in landscape',W/2,H/2+102);
}

/* ---------- main loop ---------- */
let lastT=0;
function frame(ts){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,lastT?(ts-lastT)/1000:.016);lastT=ts;stateT+=dt;
  if(PORTRAIT){if(state==='night'&&N)N.paused=true;renderRotate();return;}
  if(state==='day'&&G)updateDay(dt);
  if(state==='night'&&N)updateNight(dt);
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#000';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.setTransform(DPR*SC,0,0,DPR*SC,DPR*OXp,DPR*OYp);
  ctx.save();ctx.beginPath();ctx.rect(0,0,VW,VH);ctx.clip();
  ctx.fillStyle=C.bg;ctx.fillRect(0,0,VW,VH);
  const tm=ts/1000;
  if(state==='night'&&N)renderNight(tm);
  else if(state==='day'&&G)renderDay();
  else if(state==='prep'&&G)renderPrep();
  else if(state==='travel'&&G)renderTravel();
  else if(state==='dawn'&&G)renderDawn();
  else if(state==='over'&&G)renderOver();
  else if(state==='win'&&G)renderWin();
  else if(state==='help')renderHelp();
  else renderMenu(tm,dt);
  ctx.restore();
}
window.addEventListener('resize',()=>{resize();});
loadSave();
window.__dh={get G(){return G;},get N(){return N;},get state(){return state;},set state(v){setState(v);},get M(){return M;},
  newGame,openBuilding,startSearch,finishSearch,repairHour,toPrep,startNight,toTravel,doTravel,autoLoadout,validateLoad,placeTrap,endNight,
  update(dt){if(state==='day'&&G)updateDay(dt);if(state==='night'&&N)updateNight(dt);},
  searchNow(i){G.ui={k:'search',i};finishSearch();G.ui=null;},setBot(b){BOT=b;},
  tap(x,y){const p={x,y,role:null};onDown(p);onUp(p);},VW:()=>VW,VH:()=>VH,STAGES,WEAPONS,BT,NB_X,LANE_T,LANE_B};
requestAnimationFrame(frame);
