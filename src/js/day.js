/* ---------- day phase logic ---------- */
function newGame(){G=newRun();M.runs++;hasSave=true;setState('day');persist();}
function gameOver(reason){G.alive=false;G.reason=reason;M.best=Math.max(M.best,G.town.stage*10+G.day);setState('over');sfx('bad');N=null;try{localStorage.setItem(SAVE_KEY,JSON.stringify({M,run:null}));}catch(e){}hasSave=false;}
function openBuilding(i){const b=G.town.bs[i];if(!b||b.searched||G.ui)return;if(b.hours>G.hours){sfx('bad');G.flash={t:1.2,s:'Only '+G.hours+'h left today, this needs '+b.hours+'h.'};return;}G.ui={k:'confirm',i};sfx('tap');}
function startSearch(i){const b=G.town.bs[i];if(!b||b.searched||b.hours>G.hours)return;G.ui={k:'search',i,t:0,dur:.5+.22*b.hours};sfx('door');}
function finishSearch(){
  const i=G.ui.i,b=G.town.bs[i],L=b.loot,items=[];
  b.searched=true;G.hours-=b.hours;
  if(L.sup>0){G.supplies+=L.sup;items.push({c:'#e0b85a',s:'+'+L.sup+' day'+(L.sup>1?'s':'')+' of supplies'});}
  if(L.surv){if(G.crew.length<MAX_CREW){const nm=pick(NAMES.filter(n=>!G.crew.some(c=>c.n===n)));G.crew.push({n:nm,sk:ri(0,3),jk:ri(0,4),pn:ri(0,3),hair:pick(['#2b2118','#5a3a1e','#8a6a2a','#1b1b1b','#7a2a1a']),cap:Math.random()<.3?pick(['#3a4f6a','#6a3a3a','#4a4a3a']):null});G.rescued++;items.push({c:'#86b85e',s:'Survivor found: '+nm+' joins you'});}else{G.supplies++;items.push({c:'#e0b85a',s:'+1 day of supplies (camp is full)'});}}
  if(L.wp){const id=L.fixed&&!G.weapons.includes(L.fixed)?L.fixed:pickWeapon(G.town.tier,G.weapons);if(id){G.weapons.push(id);items.push({c:'#e8e2d0',s:'Weapon: '+WEAPONS[id].n});}else{G.supplies++;items.push({c:'#e0b85a',s:'+1 day of supplies'});}}
  if(L.trap){G.traps[L.trap.k]+=L.trap.n;items.push({c:'#d2884a',s:'Traps: '+L.trap.n+' x '+TRAPS[L.trap.k].n});}
  G.found+=items.length;
  addLog(BT[b.type].n+': '+(items.length?items.map(x=>x.s).join(', '):'nothing.'));
  G.ui={k:'result',i,items};sfx(items.length?'find':'tap');persist();
}
function repairHour(){if(G.ui||G.hours<1||G.bar>=G.town.barMax)return;const add=7+3*G.crew.length;G.bar=Math.min(G.town.barMax,G.bar+add);G.hours--;addLog('Spent an hour on the barricade (+'+add+').');sfx('bar');persist();}
function toPrep(){if(G.ui)return;validateLoad();if(!G.prepDone){autoLoadout();G.prepDone=true;}G.placed=G.placed||[];setState('prep');persist();}
function toTravel(){if(G.ui)return;G.route=STAGES[G.town.stage+1]||null;if(G.route)setState('travel');}
function doTravel(opt){
  if(G.supplies<opt.trav)return;
  G.supplies-=opt.trav;G.day+=opt.trav;
  if(G.day>DAYS_LIMIT){gameOver('late');return;}
  const prev=G.town.n;G.town=makeTown(G.town.stage+1,opt);G.bar=G.town.barMax;G.hours=DAY_HOURS;G.placed=[];G.prepDone=false;G.ui=null;
  G.log=['Left '+prev+'. '+opt.trav+' days on the road. Arrived in '+opt.n+'.'];setState('day');sfx('door');persist();
}
function placeTrap(k,x,y){const used=G.placed.filter(t=>t.k===k).length;if(G.traps[k]-used<=0)return;G.placed.push({k,x,y});sfx('tap');}
function trapLeft(k){return G.traps[k]-G.placed.filter(t=>t.k===k).length;}

/* ---------- day rendering ---------- */
const HINT={'$':'Shops like this often hold supplies.',gun:'A likely spot for weapons and traps.',gas:'Fuel, supplies, maybe traps.','':'Houses and clinics are where survivors turn up.'};
function drawTownMap(x0,y0,w,h){
  const T0=G.town;
  // ground
  const g=ctx.createLinearGradient(0,y0,0,y0+h);g.addColorStop(0,'#33402f');g.addColorStop(1,'#26301f');ctx.fillStyle=g;ctx.fillRect(x0,y0,w,h);
  const cw=w/4,ch=h/3;
  ctx.fillStyle='#3b3f45';for(let c=0;c<=4;c++)ctx.fillRect(x0+c*cw-5,y0,10,h);for(let r=0;r<=3;r++)ctx.fillRect(x0,y0+r*ch-5,w,10);
  ctx.fillStyle='rgba(230,215,150,.35)';for(let c=1;c<4;c++)for(let y=y0;y<y0+h;y+=22)ctx.fillRect(x0+c*cw-1,y,2,10);
  const occ={};T0.bs.forEach((b,i)=>occ[b.cell]=i);
  for(let cell=0;cell<12;cell++){
    const cx=x0+(cell%4)*cw,cy=y0+Math.floor(cell/4)*ch,bx=cx+9,by=cy+9,bw=cw-18,bh=ch-18;
    if(occ[cell]===undefined){ctx.fillStyle='#2f3b2a';rr(bx,by,bw,bh,8);ctx.fill();for(let k=0;k<5;k++){const tx=bx+12+((cell*37+k*53)%(bw-24)),ty=by+12+((cell*19+k*31)%(bh-24));ctx.fillStyle='#1f2d1d';ctx.beginPath();ctx.arc(tx,ty,9,0,7);ctx.fill();ctx.fillStyle='#35502f';ctx.beginPath();ctx.arc(tx-2,ty-2,6,0,7);ctx.fill();}continue;}
    const i=occ[cell],b=T0.bs[i],can=b.hours<=G.hours;
    drawBuilding(b,bx,by,bw,bh,{});
    TS(BT[b.type].n,bx+bw/2,by+18,12.5,b.searched?'#aab1b4':C.txt,'center');
    if(!b.searched){rr(bx+8,by+bh-40,40,22,11);ctx.fillStyle=can?'rgba(16,20,24,.9)':'rgba(110,30,22,.92)';ctx.fill();T(b.hours+'h',bx+28,by+bh-28,15,can?C.amber:'#ffb0a0','center');}
    else{ctx.fillStyle='rgba(8,10,12,.45)';rr(bx,by,bw,bh,6);ctx.fill();}
    if(!can&&!b.searched){ctx.fillStyle='rgba(8,10,12,.4)';rr(bx,by,bw,bh,6);ctx.fill();}
    btns.push({x:bx,y:by,w:bw,h:bh,fn:()=>openBuilding(i)});
  }
}
function chip(x,y,w,h,label,val,col){rr(x,y,w,h,8);ctx.fillStyle=C.panel2;ctx.fill();T(label,x+9,y+h/2,11,C.dim,'left','normal');T(String(val),x+w-9,y+h/2+1,19,col||C.txt,'right');}
function renderDay(){
  btns=[];const t=G.town;
  ctx.fillStyle='#13171a';ctx.fillRect(0,0,VW,VH);
  // top bar
  const tb=ctx.createLinearGradient(0,0,0,46);tb.addColorStop(0,'#232b31');tb.addColorStop(1,'#171c20');ctx.fillStyle=tb;ctx.fillRect(0,0,VW,46);ctx.fillStyle='#000';ctx.fillRect(0,46,VW,2);
  TS('DAY '+G.day,PADL,22,24,C.amber);T('of '+DAYS_LIMIT,PADL+78,24,13,C.dim,'left','normal');
  T(t.n,VW/2,17,20,C.txt,'center');T(G.log[G.log.length-1]||'',VW/2,36,11.5,C.dim,'center','normal');
  const px0=VW-PADR-12*14-60;T(G.hours+'h left',VW-PADR,16,15,G.hours<=3?C.red:C.txt,'right');
  for(let i=0;i<12;i++){ctx.fillStyle=i<G.hours?C.amber:'#2c353b';rr(VW-PADR-168+i*14,28,10,10,3);ctx.fill();}
  const panelW=196,px=VW-PADR-panelW,mx=PADL,mw=px-12-PADL;
  drawTownMap(mx,54,mw,VH-60);
  // side panel
  rr(px,54,panelW,VH-60,10);ctx.fillStyle=C.panel;ctx.fill();ctx.strokeStyle='#2c353b';ctx.lineWidth=2;ctx.stroke();
  const cw=(panelW-24)/2;
  chip(px+8,62,cw,32,'SUPPLIES',G.supplies,G.supplies<=0?C.red:C.green);chip(px+16+cw,62,cw,32,'CREW',G.crew.length+'/'+MAX_CREW);
  chip(px+8,100,cw,32,'GUNS',G.weapons.length);chip(px+16+cw,100,cw,32,'TRAPS',G.traps.bear+G.traps.mine+G.traps.gas);
  T('BARRICADE',px+10,148,11,C.dim,'left','normal');T(Math.ceil(G.bar)+' / '+t.barMax,px+panelW-10,148,13,G.bar<t.barMax*.4?C.red:C.txt,'right');
  bar(px+10,157,panelW-20,9,G.bar/t.barMax,G.bar/t.barMax>.4?'#c79a55':C.red);
  const rep=7+3*G.crew.length;
  btn(px+10,172,panelW-20,38,'Repair (1h)',repairHour,{dis:!!G.ui||G.hours<1||G.bar>=t.barMax,sub:G.bar>=t.barMax?'fully repaired':'+'+rep+' HP',sz:15});
  btn(px+10,216,panelW-20,44,G.hours<=0?'Night falls':'Prepare for night',toPrep,{c1:'#4a3420',c2:'#352417',line:C.amber,tc:C.amber,sz:16,sub:G.hours>0?'skips '+G.hours+'h':'',dis:!!G.ui});
  const nx=STAGES[t.stage+1];
  if(nx)btn(px+10,266,panelW-20,40,'Travel on...',toTravel,{sz:15,dis:!!G.ui,sub:nx.length>1?'choose a route':nx[0].trav+' days'});
  btn(px+10,VH-6-34-8,panelW-20,34,'Menu',()=>{persist();setState('menu');},{sz:13,dis:!!G.ui});
  if(G.flash&&G.flash.t>0){rr(mx+mw/2-190,VH-52,380,30,15);ctx.fillStyle='rgba(120,30,22,.95)';ctx.fill();T(G.flash.s,mx+mw/2,VH-37,14,C.txt,'center');}
  if(G.ui)renderModal();
}
function modalCard(w,h){btns.push({x:0,y:0,w:VW,h:VH,fn:()=>{}});ctx.fillStyle='rgba(0,0,0,.62)';ctx.fillRect(0,0,VW,VH);const x=(VW-w)/2,y=(VH-h)/2;rr(x,y,w,h,14);const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#2b343a');g.addColorStop(1,'#1b2126');ctx.fillStyle=g;ctx.fill();ctx.lineWidth=2.5;ctx.strokeStyle='#56656e';ctx.stroke();return{x,y};}
function renderModal(){
  const u=G.ui,b=G.town.bs[u.i],d=BT[b.type];
  if(u.k==='confirm'){const m=modalCard(360,200);
    TS(d.n,m.x+180,m.y+34,26,C.amber,'center');T('Takes '+b.hours+' hours  ·  you have '+G.hours+'h',m.x+180,m.y+68,15,C.txt,'center');
    T(HINT[d.hint]||'',m.x+180,m.y+94,13,C.dim,'center','normal');
    btn(m.x+24,m.y+128,150,46,'Search',()=>startSearch(u.i),{c1:'#4a3420',c2:'#352417',line:C.amber,tc:C.amber,sz:18});
    btn(m.x+186,m.y+128,150,46,'Cancel',()=>{G.ui=null;},{sz:16});}
  else if(u.k==='search'){const m=modalCard(360,150);
    TS('Searching the '+d.n.toLowerCase()+'...',m.x+180,m.y+44,20,C.txt,'center');bar(m.x+40,m.y+82,280,12,u.t/u.dur,C.amber);T(b.hours+' hours pass',m.x+180,m.y+114,13,C.dim,'center','normal');}
  else{const m=modalCard(400,60+Math.max(1,u.items.length)*30+84);
    TS(d.n,m.x+200,m.y+30,22,C.amber,'center');
    if(!u.items.length)T('Nothing but dust and broken glass.',m.x+200,m.y+74,16,C.dim,'center','normal');
    u.items.forEach((it,k)=>{ctx.fillStyle=it.c;ctx.beginPath();ctx.arc(m.x+50,m.y+74+k*30,6,0,7);ctx.fill();T(it.s,m.x+66,m.y+74+k*30,16,C.txt);});
    const by=m.y+60+Math.max(1,u.items.length)*30+22;
    if(G.hours<=0)btn(m.x+100,by,200,44,'Night falls...',()=>{G.ui=null;toPrep();},{sz:17,c1:'#4a3420',c2:'#352417',line:C.amber,tc:C.amber});
    else btn(m.x+100,by,200,44,'OK',()=>{G.ui=null;},{sz:17});}
}
function updateDay(dt){
  if(G.flash&&G.flash.t>0)G.flash.t-=dt;
  if(G.ui&&G.ui.k==='search'){G.ui.t+=dt;if(G.ui.t>=G.ui.dur)finishSearch();}
}

/* ---------- travel screen ---------- */
function renderTravel(){
  btns=[];const opts=G.route;ctx.fillStyle='#12171a';ctx.fillRect(0,0,VW,VH);
  const g=ctx.createLinearGradient(0,0,0,VH);g.addColorStop(0,'#1f2a2d');g.addColorStop(1,'#101417');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);
  TS('CHOOSE YOUR ROUTE',VW/2,34,28,C.amber,'center');
  T('Supplies: '+G.supplies+'     Day '+G.day+' of '+DAYS_LIMIT,VW/2,62,15,C.txt,'center');
  const cw=Math.min(300,(VW-PADL-PADR-24)/opts.length),tot=cw*opts.length+24*(opts.length-1),x0=(VW-tot)/2;
  opts.forEach((o,i)=>{const x=x0+i*(cw+24),y=78,h=268;rr(x,y,cw,h,14);ctx.fillStyle=C.panel;ctx.fill();ctx.lineWidth=2.5;ctx.strokeStyle='#3b4850';ctx.stroke();
    TS(o.n,x+cw/2,y+30,24,C.txt,'center');
    wrap(o.d,cw-32,13).forEach((l,k)=>T(l,x+cw/2,y+60+k*17,13,C.dim,'center','normal'));
    const rows=[['Road',o.trav+' days  ('+o.trav+' supplies)',G.supplies<o.trav?C.red:C.txt],['Crowds',o.pop<1?'Thin':o.pop>1.15?'Heavy':'Normal',C.txt],['Barricade',o.bar+' HP',C.txt],['Loot tier',String(o.tier),C.txt]];
    rows.forEach((r,k)=>{T(r[0],x+18,y+104+k*22,13,C.dim,'left','normal');T(r[1],x+cw-18,y+104+k*22,14,r[2],'right');});
    const need=Math.max(0,o.trav-G.supplies),late=G.day+o.trav>DAYS_LIMIT;
    btn(x+18,y+h-58,cw-36,44,need?'Need '+need+' more supplies':(late?'Too late':'Go'),()=>doTravel(o),{dis:need>0||late,sz:16,c1:'#4a3420',c2:'#352417',line:C.amber,tc:C.amber,sub:late&&!need?'arrive after day '+DAYS_LIMIT:''});});
  btn(PADL,VH-50,120,38,'Back',()=>setState('day'),{sz:15});
}

/* ---------- prepare for night ---------- */
function prepGeom(){const lw=290,fx=PADL+lw+14,fw=VW-PADR-fx;return{lw,fx,fw,fy:54,f:fw/(NB_X()+110),fh:150};}
function renderPrep(){
  btns=[];validateLoad();ctx.fillStyle='#12171a';ctx.fillRect(0,0,VW,VH);
  TS('NIGHT '+(G.town.nights+1)+' · PREPARE',PADL,24,24,C.amber);T(G.town.n+' · Day '+G.day+' of '+DAYS_LIMIT,VW-PADR,24,14,C.dim,'right','normal');
  const P=prepGeom();let y=48;
  rr(PADL,y,P.lw,VH-y-58,10);ctx.fillStyle=C.panel;ctx.fill();
  T('WEAPONS  (tap a slot to change)',PADL+10,y+14,11,C.dim,'left','normal');y+=26;
  const rows=[];rows.push(['YOU · main','you',0]);rows.push(['YOU · backup','you',1]);G.crew.forEach((c,i)=>rows.push([c.n,'crew',i]));
  const rh=Math.min(36,(VH-y-70)/rows.length);
  rows.forEach(r=>{const w=r[1]==='you'?G.load.you[r[2]]:G.load.crew[r[2]];
    T(r[0],PADL+12,y+rh/2-1,13,r[1]==='you'?C.amber:C.txt,'left','bold');
    btn(PADL+112,y,P.lw-122,rh-4,w?WEAPONS[w].n:'(none)',()=>cycleSlot(r[1],r[2]),{sz:14,tc:w?C.txt:C.dim,sub:''});y+=rh;});
  btn(PADL+10,VH-58-38,P.lw-20,30,'Auto assign',()=>{autoLoadout();sfx('tap');},{sz:13});
  // field
  ctx.save();ctx.beginPath();rr(P.fx,P.fy,P.fw,P.fh+50,10);ctx.clip();
  ctx.translate(P.fx,P.fy-200*P.f+4);ctx.scale(P.f,P.f);
  ctx.fillStyle='#15171b';ctx.fillRect(-50,0,VW+200,900);drawNightBG(0);const bx=NB_X();drawBarricade(bx,214,362,G.bar/G.town.barMax);
  for(const t of G.placed)drawTrap(t.k,t.x,t.y,SY(t.y),false);
  drawSurvivor(bx+44,PY,SY(PY),{sk:0,jk:0,pn:0,pack:true,cap:'#3a4f6a'},Math.PI,G.load.you[0]||'pistol',0);
  G.crew.forEach((c,i)=>{const p=CREW_POS[i%4];drawSurvivor(bx+p[0],p[1],SY(p[1]),c,Math.PI,G.load.crew[i]||'pistol',0);});
  ctx.restore();ctx.lineWidth=2.5;ctx.strokeStyle='#46535b';rr(P.fx,P.fy,P.fw,P.fh+50,10);ctx.stroke();
  T('Tap the road to lay traps. Tap a trap to pick it up.',P.fx+P.fw/2,P.fy+P.fh+66,12,C.dim,'center','normal');
  // trap chips
  const kinds=['bear','mine','gas'],tw=(P.fw-16)/3;
  kinds.forEach((k,i)=>{const left=trapLeft(k),sel=G.trapSel===k;btn(P.fx+i*(tw+8),P.fy+P.fh+78,tw,44,TRAPS[k].n,()=>{G.trapSel=k;sfx('tap');},{sz:13,dis:G.traps[k]<=0,sub:left+' left',line:sel?C.amber:C.line,c1:sel?'#4a3420':undefined,c2:sel?'#352417':undefined});});
  btn(PADL,VH-50,120,38,'Back',()=>{setState('day');},{sz:15,dis:G.hours<=0});
  btn(VW-PADR-220,VH-54,220,44,'Begin the night',startNight,{sz:20,c1:'#5a3a22',c2:'#3d2716',line:C.amber,tc:C.amber});
}
function prepDown(p){
  if(hitBtn(p))return;
  const P=prepGeom();if(p.x<P.fx||p.x>P.fx+P.fw||p.y<P.fy||p.y>P.fy+P.fh+50)return;
  const wx=(p.x-P.fx)/P.f,wy=(p.y-P.fy+200*P.f-4)/P.f;
  for(let i=G.placed.length-1;i>=0;i--){const t=G.placed[i];if(Math.hypot(t.x-wx,t.y-wy)<22){G.placed.splice(i,1);sfx('tap');return;}}
  if(!G.trapSel||G.traps[G.trapSel]<=0)G.trapSel=['bear','mine','gas'].find(k=>trapLeft(k)>0)||null;
  if(G.trapSel&&wx>70&&wx<NB_X()-70&&wy>=LANE_T&&wy<=LANE_B)placeTrap(G.trapSel,wx,wy);
}

/* ---------- dawn summary ---------- */
function renderDawn(){
  btns=[];const d=G.dawn;
  const g=ctx.createLinearGradient(0,0,0,VH);g.addColorStop(0,'#3d2a3a');g.addColorStop(.5,'#9a5a3a');g.addColorStop(1,'#1a1412');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);
  ctx.fillStyle='#ffd27a';ctx.beginPath();ctx.arc(VW*.5,150,56,0,7);ctx.fill();ctx.fillStyle='#14100e';ctx.fillRect(0,150,VW,VH);
  const m=modalCard(420,250);
  TS('DAWN',m.x+210,m.y+34,32,C.amber,'center');T('You made it through night '+d.n+'.',m.x+210,m.y+66,16,C.txt,'center');
  d.lines.forEach((s,i)=>T(s,m.x+210,m.y+98+i*24,15,C.dim,'center','normal'));
  btn(m.x+110,m.y+250-62,200,46,'Start day '+G.day,()=>{setState('day');persist();},{sz:18,c1:'#4a3420',c2:'#352417',line:C.amber,tc:C.amber});
}
