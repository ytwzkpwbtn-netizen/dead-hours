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
function onUp(p){if(p.role==='aim'&&N&&N.aimP===p)N.aimP=null;}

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
  TS('DEAD HOURS',PADL+8,74,54,C.txt);ctx.fillStyle=C.red;ctx.fillRect(PADL+10,106,210,3);
  T('Thirty days. One road. The last boats leave Harbor City.',PADL+10,130,13.5,C.dim,'left','normal');
  let y=160;
  if(hasSave&&G&&G.alive){btn(PADL+8,y,230,50,'Continue',()=>{G.ui=null;setState('day');},{sz:19,c1:'#4a3220',c2:'#332216',line:C.amber,tc:C.amber,sub:G.town.n+' · day '+G.day});y+=58;}
  btn(PADL+8,y,230,hasSave?40:50,'New run',()=>newGame(),{sz:hasSave?15:19,sub:hasSave?'erases your current run':''});y+=hasSave?50:58;
  btn(PADL+8,y,110,36,'How to play',()=>setState('help'),{sz:13});
  btn(PADL+128,y,110,36,M.mute?'Sound: off':'Sound: on',()=>{M.mute=!M.mute;persist();},{sz:13});
  T('Runs '+M.runs+'   ·   escaped '+M.wins+'   ·   v'+VERSION,PADL+10,VH-14,10.5,C.dim,'left','normal');
}
function renderHelp(){
  btns=[];ctx.fillStyle='#0f1214';ctx.fillRect(0,0,VW,VH);
  TS('HOW TO PLAY',VW/2,28,24,C.amber,'center');
  const L=[['THE GOAL','Reach Harbor City before day '+DAYS_LIMIT+' ends. The road between towns costs days, and the same number of supplies.'],
    ['DAYS','You get 12 hours. Every building takes a set time to search, and bigger ones take longer. What you find is random: supplies for the road, weapons, survivors, traps. Weapons get better the further you travel. Repair the barricade an hour at a time.'],
    ['PREPARE','Each town you hole up in a different building. Hand weapons to your survivors, then lay bear traps, land mines and gas cylinders on the floor. Shoot a gas cylinder to set it off.'],
    ['NIGHTS','Touch and hold to aim and fire. Automatic weapons keep firing while held. Pistols, shotguns and rifles need a tap per shot. Aim for the head. Armored zombies shrug off body shots, and zombies carrying weapons can kill your survivors over the barricade. If the barricade falls, the run is over.']];
  let y=56;const w=VW-PADL-PADR-20;
  L.forEach(r=>{T(r[0],PADL+10,y,12.5,C.amber);y+=16;wrap(r[1],w,12.5).forEach(l=>{T(l,PADL+10,y,12.5,C.txt,'left','normal');y+=15.5;});y+=8;});
  btn(VW/2-70,VH-46,140,36,'Back',()=>setState('menu'),{sz:14});
}
function renderOver(){
  btns=[];
  if(SCN){ctx.drawImage(SCN.nt,0,0,VW,VH);ctx.fillStyle='rgba(30,4,2,.78)';ctx.fillRect(0,0,VW,VH);}else{ctx.fillStyle='#120807';ctx.fillRect(0,0,VW,VH);}
  drawGrain();
  TS(G.reason==='late'?'TOO LATE':'OVERRUN',VW/2,66,48,C.red,'center');
  T(G.reason==='late'?'The last boat left without you.':G.reason==='overrun'?'The barricade fell and the dead poured in.':'Run ended.',VW/2,106,15,C.txt,'center','normal');
  const rows=[['Reached',G.town.n+', day '+G.day],['Zombies put to rest',String(G.kills)],['Survivors rescued',String(G.rescued)],['Nights survived',String(G.nightsWon)]];
  rows.forEach((r,i)=>{T(r[0],VW/2-130,148+i*26,14,C.dim,'left','normal');T(r[1],VW/2+130,148+i*26,15,C.txt,'right');});
  btn(VW/2-110,VH-96,220,46,'New run',()=>newGame(),{sz:18,c1:'#4a3220',c2:'#332216',line:C.amber,tc:C.amber});
  btn(VW/2-110,VH-44,220,34,'Menu',()=>setState('menu'),{sz:13});
}
function renderWin(){
  btns=[];
  let g=ctx.createLinearGradient(0,0,0,VH*.55);g.addColorStop(0,'#2e3540');g.addColorStop(1,'#a87a5e');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH*.55);
  g=ctx.createLinearGradient(0,VH*.55,0,VH);g.addColorStop(0,'#5a5450');g.addColorStop(1,'#151819');ctx.fillStyle=g;ctx.fillRect(0,VH*.55,VW,VH);
  ctx.fillStyle='rgba(255,220,170,.5)';ctx.beginPath();ctx.arc(VW*.72,VH*.55,34,Math.PI,0);ctx.fill();
  ctx.strokeStyle='rgba(255,220,170,.12)';for(let y=VH*.57;y<VH;y+=7){ctx.beginPath();ctx.moveTo(VW*.6+rnd(-30,30),y);ctx.lineTo(VW*.84+rnd(-30,30),y);ctx.stroke();}
  ctx.fillStyle='#1a1c1e';ctx.beginPath();ctx.moveTo(VW*.5,VH*.55);ctx.lineTo(VW*.66,VH*.55);ctx.lineTo(VW*.64,VH*.59);ctx.lineTo(VW*.52,VH*.59);ctx.fill();ctx.fillRect(VW*.56,VH*.5,20,12);ctx.fillRect(VW*.585,VH*.46,4,10);
  ctx.fillStyle='#0f1112';ctx.fillRect(0,VH*.66,VW*.35,VH);for(let x=0;x<VW*.35;x+=26)ctx.fillRect(x,VH*.66,6,VH);
  drawGrain();
  TS('ESCAPED',VW/2,56,48,C.amber,'center');T('The boats pull away at first light.',VW/2,94,16,C.txt,'center','normal');
  T('Put to rest: '+G.kills+'    ·    survivors with you: '+G.crew.length+'    ·    nights: '+G.nightsWon,VW/2,120,13.5,C.txt,'center','normal');
  btn(VW/2-110,VH-96,220,46,'New run',()=>newGame(),{sz:18,c1:'#4a3220',c2:'#332216',line:C.amber,tc:C.amber});
  btn(VW/2-110,VH-44,220,34,'Menu',()=>setState('menu'),{sz:13});
}
function renderRotate(){
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#0c0e10';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.setTransform(DPR,0,0,DPR,0,0);const W=window.innerWidth,H=window.innerHeight;
  ctx.strokeStyle=C.amber;ctx.lineWidth=3;rr(W/2-28,H/2-60,56,92,9);ctx.stroke();ctx.fillStyle=C.amber;ctx.fillRect(W/2-8,H/2+20,16,3);
  ctx.font='bold 21px '+FONT;ctx.textAlign='center';ctx.fillStyle=C.txt;ctx.fillText('Rotate your phone',W/2,H/2+76);
  ctx.font='14px '+FONT;ctx.fillStyle=C.dim;ctx.fillText('Dead Hours is played in landscape',W/2,H/2+99);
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
  if(FADE>0){FADE=Math.max(0,FADE-dt);ctx.fillStyle='rgba(0,0,0,'+(FADE/.28)+')';ctx.fillRect(0,0,VW,VH);}
  ctx.restore();
}
loadSave();
window.__dh={get G(){return G;},get N(){return N;},get state(){return state;},set state(v){setState(v);},get M(){return M;},
  newGame,openBuilding,startSearch,finishSearch,repairHour,toPrep,startNight,toTravel,doTravel,autoLoadout,validateLoad,placeTrap,endNight,
  update(dt){if(state==='day'&&G)updateDay(dt);if(state==='night'&&N)updateNight(dt);},
  searchNow(i){searchOne(i);},tick(i){mapTapIndex(i);},searchTicked,setBot(b){BOT=b;},zHead(z){return zParts(z).h;},
  tap(x,y){const p={x,y,role:null};onDown(p);onUp(p);},VW:()=>VW,VH:()=>VH,STAGES,WEAPONS,BT,bxAt,LANE_T,LANE_B};
requestAnimationFrame(frame);
