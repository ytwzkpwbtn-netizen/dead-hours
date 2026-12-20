/* ---------- input dispatch ---------- */
function onDown(p){
  if(PORTRAIT)return;
  if(state==='night'&&N){
    if(hitBtn(p))return;
    if(!N.paused&&N.over<=0){N.aimP=p;p.role='aim';N.tapBuf=.22;}
    return;}
  if(state==='prep'){prepDown(p);return;}
  hitBtn(p);
}
function onUp(p){if(p.role==='aim'&&N&&N.aimP===p)N.aimP=null;if(state==='prep')prepUp(p);}

/* ---------- menu: the first shelter, the dead already at the boards ---------- */
let MENU=null;
function menuScene(){
  if(MENU&&MENU.vw===VW)return MENU;
  const zs=[];for(let i=0;i<9;i++){const t=pick(['normal','normal','normal','runner','fat','dog']),y=rnd(LANE_T+6,LANE_B-6);zs.push(Object.assign(zLook(t),{t,x:rnd(-200,bxAt(y)-40),y,s:SY(y),hp:1,max:1,sp:ZT[t].sp*(t==='runner'?.5:.8),ph:Math.random()*6,hit:0,stuck:0,dying:0,atk:false,off:rnd(0,20)}));}
  MENU={vw:VW,zs,barr:makeBarricade('house')};return MENU;
}
function renderMenu(tm,dt){
  btns=[];const S=sceneFor('house'),Mn=menuScene();
  ctx.drawImage(S.bg,0,0,VW,VH);
  for(const z of Mn.zs){const stop=bxAt(z.y)-13*z.s-z.off*z.s*.5;if(z.x<stop){z.atk=false;z.x+=z.sp*z.s*dt;z.ph+=dt*(1.6+z.sp*.09);}else z.atk=true;if(Math.random()<dt*.04){z.x=-rnd(40,200);z.y=rnd(LANE_T+6,LANE_B-6);z.s=SY(z.y);}}
  const L=[];for(const z of Mn.zs)L.push({y:z.y,f:()=>drawZombie(z,tm)});barricadeItems(L,Mn.barr,.82);lanternItem(L,tm);
  const pp=defPos(-1);L.push({y:pp.y,f:()=>drawSurvivor(pp.x,pp.y,SY(pp.y),YOU,Math.PI+.12+Math.sin(tm*.6)*.05,'rifle',tm,{})});
  const p1=defPos(1);L.push({y:p1.y,f:()=>drawSurvivor(p1.x,p1.y,SY(p1.y),{sk:2,jk:2,pn:1,hair:'#3a2a1c',lh:true},Math.PI+.08,'shotgun',tm,{})});
  drawList(L);ctx.drawImage(S.lt,0,0,VW,VH);lampGlow(tm);
  const g=ctx.createLinearGradient(0,0,VW*.62,0);g.addColorStop(0,'rgba(4,5,7,.92)');g.addColorStop(.7,'rgba(4,5,7,.55)');g.addColorStop(1,'rgba(4,5,7,0)');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);
  drawGrain();
  TS('DEAD',PADL+6,62,58,'#e3d6b6');TS('HOURS',PADL+10,116,58,'#b8402c');sprayLine(PADL+12,144,PADL+250,141,3,'rgba(184,64,44,.85)');
  paper(PADL+8,154,322,26);tape(PADL+16,156,30,-.5);T('Thirty days. The last boats leave Harbor City.',PADL+18,167,10.5,INK.txt,'left','normal');
  let y=192;
  if(hasSave&&G&&G.alive){btn(PADL+8,y,230,50,'Continue',()=>{G.ui=null;if(G.phase==='prep')toPrep();else setState('day');},{sz:19,line:C.amber,sub:G.town.n+', day '+G.day});y+=56;}
  btn(PADL+8,y,230,hasSave?40:50,'New run',()=>newGame(),{sz:hasSave?15:19,sub:hasSave?'erases your current run':'',line:hasSave?undefined:C.amber});y+=hasSave?50:58;
  btn(PADL+8,y,110,36,'How to play',()=>setState('help'),{sz:13,kind:'tag'});
  btn(PADL+128,y,110,36,M.mute?'Sound: off':'Sound: on',()=>{M.mute=!M.mute;if(M.mute)ambStop();persist();},{sz:13,kind:'tag'});
  T('runs '+M.runs+'  /  escaped '+M.wins+'  /  v'+VERSION,PADL+10,VH-14,10.5,'#c6baa0','left','normal');
}
function renderHelp(){
  btns=[];drawTable();const px=PADL+10,pw=VW-PADL-PADR-20;paper(px,10,pw,VH-66);tape(px+pw/2,12,60,.04);PAPER=true;
  TS('HOW TO STAY ALIVE',px+pw/2,34,20,INK.txt,'center');
  const colW=(pw-66)/2,xL=px+22,xR=px+44+colW,top=54;
  const A=[['The goal','Reach Harbor City before day '+DAYS_LIMIT+' ends. Every road costs days and food, and everyone eats 1 food a day.'],
    ['Each day','You get 6 hours, plus 3 for every survivor. Tap buildings to search them and set repair hours, tap the barricade to fortify it, then press Go to next night. Events can interrupt the day.'],
    ['The road','Tap Travel for the county map. Symbols show each road and what waits in each town; the Key button explains them. Skulls mean bigger nights.']];
  const B=[['Nights','Drag weapons onto survivors in the armory, then slide across to lay traps. Touch and hold to aim. Automatic weapons fire while held; others need a tap per shot. Aim for the head.'],
    ['Your group','Survivors have classes. Their abilities fire on their own while morale is Steady. A first hit wounds, a second kills. Loud choices raise Noise, which makes the next night bigger.'],
    ['Guns and gear','Gear upgrades the whole group. Guns wear slowly: repair them, fit parts and craft at the workbench. If the barricade falls, the run is over.']];
  const col=(rows,x)=>{let y=top;rows.forEach(r=>{T(r[0],x,y,14.5,INK.red,'left','marker');y+=17;wrap(r[1],colW,11.8,'normal').forEach(l=>{T(l,x,y,11.8,INK.txt,'left','normal');y+=14.5;});y+=11;});};
  col(A,xL);col(B,xR);
  ctx.strokeStyle='rgba(60,40,20,.25)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(px+pw/2,top-8);ctx.lineTo(px+pw/2,VH-84);ctx.stroke();
  PAPER=false;btn(VW/2-70,VH-50,140,38,'Back',()=>setState('menu'),{sz:15,kind:'tag'});
}
function endCard(rows,y){const w=300,x=VW/2-w/2,h=24+rows.length*22;paper(x,y,w,h);tape(x+w/2,y+2,46,-.05);PAPER=true;
  rows.forEach((r,i)=>{T(r[0],x+18,y+20+i*22,12,INK.dim,'left','normal');T(r[1],x+w-18,y+20+i*22,13,INK.txt,'right','marker');});PAPER=false;}
function renderOver(){
  btns=[];
  if(SCN){ctx.drawImage(SCN.nt,0,0,VW,VH);ctx.fillStyle='rgba(30,4,2,.78)';ctx.fillRect(0,0,VW,VH);}else drawTable();
  drawGrain();
  TS(G.reason==='late'?'TOO LATE':G.reason==='starved'?'STARVED':'OVERRUN',VW/2,54,54,'#c0402c','center');sprayLine(VW/2-150,84,VW/2+150,82,3,'rgba(190,60,40,.8)');
  T(G.reason==='late'?'The last boat left without you.':G.reason==='starved'?'Three days without food. You could not go on.':G.reason==='overrun'?'The barricade fell and the dead poured in.':'Run ended.',VW/2,104,13,'#e0d6c0','center','normal');
  endCard([['Reached',G.town.n+', day '+G.day],['Zombies put to rest',String(G.kills)],['Survivors rescued',String(G.rescued)],['Nights survived',String(G.nightsWon)]],122);
  btn(VW/2-110,VH-96,220,46,'New run',()=>newGame(),{sz:18,line:C.amber});
  btn(VW/2-80,VH-46,160,36,'Menu',()=>setState('menu'),{sz:14,kind:'tag'});
}
function renderWin(){
  btns=[];
  let g=ctx.createLinearGradient(0,0,0,VH*.55);g.addColorStop(0,'#2e3540');g.addColorStop(1,'#a87a5e');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH*.55);
  g=ctx.createLinearGradient(0,VH*.55,0,VH);g.addColorStop(0,'#5a5450');g.addColorStop(1,'#151819');ctx.fillStyle=g;ctx.fillRect(0,VH*.55,VW,VH);
  ctx.fillStyle='rgba(255,220,170,.5)';ctx.beginPath();ctx.arc(VW*.78,VH*.55,34,Math.PI,0);ctx.fill();
  ctx.fillStyle='#1a1c1e';ctx.beginPath();ctx.moveTo(VW*.6,VH*.55);ctx.lineTo(VW*.76,VH*.55);ctx.lineTo(VW*.74,VH*.59);ctx.lineTo(VW*.62,VH*.59);ctx.fill();ctx.fillRect(VW*.66,VH*.5,20,12);ctx.fillRect(VW*.685,VH*.46,4,10);
  drawGrain();
  TS('ESCAPED',VW/2,50,54,'#e0b060','center');sprayLine(VW/2-130,80,VW/2+130,78,3,'rgba(224,176,96,.7)');
  T('The boats pull away at first light.',VW/2,100,13,'#f0e6d0','center','normal');
  endCard([['Put to rest',String(G.kills)],['Survivors with you',String(G.crew.length)],['Nights survived',String(G.nightsWon)]],116);
  btn(VW/2-110,VH-96,220,46,'New run',()=>newGame(),{sz:18,line:C.amber});
  btn(VW/2-80,VH-46,160,36,'Menu',()=>setState('menu'),{sz:14,kind:'tag'});
}
function renderRotate(){
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#0c0e10';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.setTransform(DPR,0,0,DPR,0,0);const W=window.innerWidth,H=window.innerHeight;
  ctx.strokeStyle=C.amber;ctx.lineWidth=3;rr(W/2-28,H/2-60,56,92,9);ctx.stroke();ctx.fillStyle=C.amber;ctx.fillRect(W/2-8,H/2+20,16,3);
  ctx.font='22px '+F_STEN;ctx.textAlign='center';ctx.fillStyle=CREAM;ctx.fillText('ROTATE YOUR PHONE',W/2,H/2+76);
  ctx.font='13px '+F_TYPE;ctx.fillStyle='#c6baa0';ctx.fillText('Dead Hours is played in landscape',W/2,H/2+99);
}

/* ---------- main loop ---------- */
let lastT=0,LASTSIG='';
// static screens are only redrawn when something on them changes (saves battery; the canvas keeps the last frame)
function staticSig(){
  if(!G||FADE>0)return null;const pr=PRESS&&performance.now()-PRESS.t<170?PRESS.x+','+PRESS.y:'';
  const base=[state,VW,VH,FONTS_OK,pr,G.town.n,G.day,G.crew.length,G.weapons.length,G.bar,G.food,G.mats,G.ammo,G.noise,G.morale|0,G.relics.length,(G.fortPlan||[]).join(),G.crew.filter(c=>c.wound).length].join('|');
  if(state==='day'){if(G.ui)return null;return base+'|'+[freeHours(),G.repairH,G.hunger,(G.tick||[]).join(),G.town.bs.map(b=>b.searched?1:0).join(''),G.flash&&G.flash.t>0?Math.ceil(G.flash.t*8):0,stateT<8,G.log[G.log.length-1],canTravel()].join('|');}
  if(state==='world')return base+'|'+G.sel+'|'+WM.key;
  if(state==='prep'){if(PG.drag||PG.bench||PG.info>=0||!prepSettled()||(PG.msg&&PG.msg.t>0))return null;return base+'|'+PG.target+'|'+JSON.stringify(G.load)+'|'+G.placed.map(t=>t.k+(t.x|0)+','+(t.y|0)).join()+'|'+JSON.stringify(G.traps);}
  if(state==='help'||state==='over'||state==='win')return base;
  return null;
}
function frame(ts){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,lastT?(ts-lastT)/1000:.016);lastT=ts;stateT+=dt;
  if(PORTRAIT){if(state==='night'&&N)N.paused=true;renderRotate();return;}
  if(state==='day'&&G)updateDay(dt);
  if(state==='night'&&N)updateNight(dt);
  const sig=staticSig();if(sig&&sig===LASTSIG)return;LASTSIG=sig||'';
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#000';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.setTransform(DPR*SC,0,0,DPR*SC,DPR*OXp,DPR*OYp);
  ctx.save();ctx.beginPath();ctx.rect(0,0,VW,VH);ctx.clip();
  ctx.fillStyle=C.bg;ctx.fillRect(0,0,VW,VH);
  const tm=ts/1000;PAPER=false;
  if(state==='night'&&N)renderNight(tm);
  else if(state==='day'&&G)renderDay();
  else if(state==='prep'&&G)renderPrep(tm,dt);
  else if(state==='world'&&G)renderWorld();
  else if(state==='dawn'&&G)renderDawn();
  else if(state==='over'&&G)renderOver();
  else if(state==='win'&&G)renderWin();
  else if(state==='help')renderHelp();
  else renderMenu(tm,dt);
  if(FADE>0){FADE=Math.max(0,FADE-dt);ctx.fillStyle='rgba(0,0,0,'+(FADE/.28)+')';ctx.fillRect(0,0,VW,VH);}
  ctx.restore();
}
loadSave();loadFonts();
window.__dh={get G(){return G;},get N(){return N;},get state(){return state;},set state(v){setState(v);},get M(){return M;},get PG(){return PG;},
  mk:makeTown,newGame,toPrep,startNight,doTravel,openWorld,autoLoadout,validateLoad,placeTrap,trapLeft,trapOk,endNight,upkeep,pressGo,runDay,runDayNow,repairPlus,repairMinus,
  hurtZ,bench:()=>BENCH,btns:()=>btns,VW:()=>VW,VH:()=>VH,townMap,ac:()=>AC,amb:()=>AMB,audBuild,SND,SND_LVL,TL:()=>TOWNLAB,WM,renderWorld,maxCrew,revealAhead,pickEvent,queueRoadEvents,queueTownEvent,queueDawnEvent,moraleState,addNoise,addMorale,levelUp:pickUp,evChoose,pumpEvents,takeRelic,upkeep2:upkeep,toggleFort,applyForts,cyclePart,overhaul,craft,useAbility,spawnZ,killZ,wInst,hasR,PARTS,ROADS,TAGS,CLASSES,RELICS,FORTS,KITS,EV,RECIPES,
  assignWeapon,unassign,holderOf,canHold,freeHours,dayHours,tickedHours,travelCost,outRoutes,routeOk,canTravel,maxRepairH,repairRate,foodDays,eatersOn,nightTotal,ammoCost,
  update(dt){if(state==='day'&&G)updateDay(dt);if(state==='night'&&N)updateNight(dt);},
  searchNow(i){return searchOne(i);},tick(i){mapTapIndex(i);},setBot(b){BOT=b;},zHead(z){return zParts(z).h;},
  down(x,y){const p={x,y,role:null};onDown(p);return p;},up(p){onUp(p);},
  tap(x,y){const p={x,y,role:null};onDown(p);onUp(p);},VW:()=>VW,VH:()=>VH,WEAPONS,BT,PERKS,bxAt,LANE_T,LANE_B,armGeom,socketRects,rackTiles,trayRects};
requestAnimationFrame(frame);
