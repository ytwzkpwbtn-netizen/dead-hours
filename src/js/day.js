/* ---------- day phase logic ---------- */
function newGame(){G=newRun();M.runs++;hasSave=true;setState('day');persist();}
function gameOver(reason){G.alive=false;G.reason=reason;M.best=Math.max(M.best,G.town.stage*10+G.day);setState('over');sfx('bad');N=null;try{localStorage.setItem(SAVE_KEY,JSON.stringify({M,run:null}));}catch(e){}hasSave=false;}
function openBuilding(i){mapTapIndex(i);}
function mapTapIndex(i){const B=townMap(G.town).bld[i];if(!B||!MAPXF){G.tick=G.tick||[];if(!G.tick.includes(i))G.tick.push(i);return;}const P=bldScreen(B,MAPXF);mapTap({x:P.x,y:P.y});}
function tickedHours(){return(G.tick||[]).reduce((a,i)=>a+G.town.bs[i].hours,0);}
function startSearch(i){G.tick=[i];searchTicked();}
function searchTicked(){
  const q=(G.tick||[]).filter(i=>G.town.bs[i]&&!G.town.bs[i].searched);if(!q.length||G.ui)return;
  if(q.reduce((a,i)=>a+G.town.bs[i].hours,0)>G.hours)return;
  G.ui={k:'search',q,qi:0,t:0,dur:.45+.18*G.town.bs[q[0]].hours,res:[]};sfx('door');
}
function searchOne(i){
  const b=G.town.bs[i],L=b.loot,items=[];
  b.searched=true;G.hours-=b.hours;
  if(L.sup>0){G.supplies+=L.sup;items.push({c:'#c9a45a',s:'+'+L.sup+' day'+(L.sup>1?'s':'')+' of supplies'});}
  if(L.surv){if(G.crew.length<MAX_CREW){const nm=pick(NAMES.filter(n=>!G.crew.some(c=>c.n===n)));G.crew.push({n:nm,sk:ri(0,3),jk:ri(0,4),pn:ri(0,3),hair:pick(['#2b2118','#5a3a1e','#8a6a2a','#1b1b1b','#7a2a1a']),cap:Math.random()<.3?pick(['#3a4452','#4e3a34','#45473a']):null,lh:Math.random()<.35});G.rescued++;items.push({c:'#86a062',s:'Survivor: '+nm+' joins you'});}else{G.supplies++;items.push({c:'#c9a45a',s:'+1 day of supplies (camp is full)'});}}
  if(L.wp){const id=L.fixed&&!G.weapons.includes(L.fixed)?L.fixed:pickWeapon(G.town.tier,G.weapons);if(id){G.weapons.push(id);items.push({c:'#ddd6c6',s:'Weapon: '+WEAPONS[id].n});}else{G.supplies++;items.push({c:'#c9a45a',s:'+1 day of supplies'});}}
  if(L.trap){G.traps[L.trap.k]+=L.trap.n;items.push({c:'#b98458',s:L.trap.n+' x '+TRAPS[L.trap.k].n});}
  G.found+=items.length;
  addLog(BT[b.type].n+': '+(items.length?items.map(x=>x.s).join(', '):'nothing.'));
  return items;
}
function finishSearch(){
  const u=G.ui;if(!u||u.k!=='search')return;const i=u.q[u.qi];u.res.push({i,items:searchOne(i)});u.qi++;
  if(u.qi<u.q.length){u.t=0;u.dur=.45+.18*G.town.bs[u.q[u.qi]].hours;sfx('door');}
  else{G.tick=[];const n=u.res.reduce((a,r)=>a+r.items.length,0);G.ui={k:'result',res:u.res};sfx(n?'find':'tap');persist();}
}
function repairHour(){if(G.ui||G.hours<1||G.bar>=G.town.barMax)return;const add=7+3*G.crew.length;G.bar=Math.min(G.town.barMax,G.bar+add);G.hours--;addLog('Spent an hour on the barricade (+'+add+').');sfx('bar');persist();}
function toPrep(){if(G.ui)return;validateLoad();if(!G.prepDone){autoLoadout();G.prepDone=true;}G.placed=G.placed||[];setState('prep');persist();}
function toTravel(){if(G.ui)return;G.route=STAGES[G.town.stage+1]||null;if(G.route)setState('travel');}
function doTravel(opt){
  if(G.supplies<opt.trav)return;
  G.supplies-=opt.trav;G.day+=opt.trav;
  if(G.day>DAYS_LIMIT){gameOver('late');return;}
  const prev=G.town.n;G.town=makeTown(G.town.stage+1,opt);G.bar=G.town.barMax;G.hours=DAY_HOURS;G.placed=[];G.prepDone=false;G.ui=null;G.tick=[];MAPCACHE=null;
  G.log=['Left '+prev+'. '+opt.trav+' days on the road. Arrived in '+opt.n+'.'];setState('day');sfx('door');persist();
}
function placeTrap(k,x,y){const used=G.placed.filter(t=>t.k===k).length;if(G.traps[k]-used<=0)return;G.placed.push({k,x,y});sfx('tap');}
function trapLeft(k){return G.traps[k]-G.placed.filter(t=>t.k===k).length;}

function renderDay(){
  btns=[];const t=G.town;drawTable();
  board(-8,-4,VW+16,50,'dark');
  paper(PADL,5,122,36);tape(PADL+61,5,34,.08);
  TS('DAY '+G.day,PADL+8,25,22,INK.txt,'left',F_MARK);T('/'+DAYS_LIMIT,PADL+114,27,13,INK.dim,'right','marker');
  TS(t.n.toUpperCase(),VW/2,16,17,CREAM,'center');
  T(fitText(G.log[G.log.length-1]||'',VW-2*(PADL+190),11,'normal'),VW/2,35,11,'#b8aa8c','center','normal');
  {const free=G.hours-tickedHours(),x=VW-PADR;T('HOURS FREE',x,12,9.5,'#b8aa8c','right','normal');const w2=TS('/'+DAY_HOURS,x,29,16,'#a89a7e','right');TS(String(free),x-w2-2,28,26,free<=2?'#d06a50':CREAM,'right');}
  const panelW=196,px=VW-PADR-panelW,mx=PADL,mw=px-14-PADL;
  drawTownMap(mx,54,mw,VH-60);
  board(px,52,panelW,VH-56,'dark');
  const cw=(panelW-24)/2;
  chip(px+8,60,cw,30,'SUPPLIES',G.supplies,G.supplies<=0?'#d06a50':'#a8c27a');chip(px+16+cw,60,cw,30,'CREW',G.crew.length+'/'+MAX_CREW);
  chip(px+8,96,cw,30,'GUNS',G.weapons.length);chip(px+16+cw,96,cw,30,'TRAPS',G.traps.bear+G.traps.mine+G.traps.gas);
  T('BARRICADE',px+10,140,10,'#b8aa8c','left','normal');T(Math.ceil(G.bar)+' / '+t.barMax,px+panelW-10,140,11,G.bar<t.barMax*.4?'#d06a50':CREAM,'right','normal');
  bar(px+10,148,panelW-20,9,G.bar/t.barMax,G.bar/t.barMax>.4?'#9c7a40':C.red);
  T(fitText('Shelter: '+INT[t.inside].where,panelW-20,10,'normal'),px+10,167,10,'#a89a7e','left','normal');
  const tk=(G.tick||[]).filter(i=>!t.bs[i].searched);G.tick=tk;const th=tickedHours(),rep=7+3*G.crew.length;
  btn(px+10,178,panelW-20-(tk.length?42:0),42,tk.length?'Search ('+tk.length+')':'Search',searchTicked,{dis:!!G.ui||!tk.length||th>G.hours,line:tk.length?C.amber:undefined,sz:15,sub:tk.length?th+'h of '+G.hours+'h':'tick buildings on the map'});
  if(tk.length)btn(px+panelW-48,180,40,38,'X',()=>{G.tick=[];sfx('tap');},{sz:15,kind:'tag'});
  btn(px+10,224,panelW-20,36,'Repair (1h)',repairHour,{dis:!!G.ui||G.hours<1||G.bar>=t.barMax,sub:G.bar>=t.barMax?'':'+'+rep+' HP',sz:14});
  btn(px+10,264,panelW-20,42,G.hours<=0?'Night falls':'Prepare for night',toPrep,{line:C.amber,sz:15,sub:G.hours>0?'skips '+G.hours+'h':'',dis:!!G.ui});
  const nx=STAGES[t.stage+1];
  if(nx)btn(px+10,310,panelW-20,36,'Travel on...',toTravel,{sz:14,dis:!!G.ui,sub:nx.length>1?'choose a route':nx[0].trav+' days'});
  btn(px+30,VH-42,panelW-60,32,'Menu',()=>{persist();setState('menu');},{sz:13,dis:!!G.ui,kind:'tag'});
  if(!G.ui&&!tk.length&&G.hours>0&&t.bs.some(b=>!b.searched)&&stateT<7){paper(mx+mw/2-160,VH-40,320,26);T('Tap buildings to tick them for searching',mx+mw/2,VH-26,11.5,INK.txt,'center','normal');}
  if(G.flash&&G.flash.t>0){paper(mx+mw/2-200,VH-46,400,32,'#e2c9b0');T(fitText(G.flash.s,384,12,'normal'),mx+mw/2,VH-29,12,INK.red,'center','normal');}
  if(G.ui)renderModal();
}
function renderModal(){
  const u=G.ui;
  if(u.k==='search'){const m=modalCard(380,146),b=G.town.bs[u.q[u.qi]],d=BT[b.type];
    TS('Searching the '+d.n.toLowerCase()+'...',m.x+190,m.y+38,18,C.txt,'center');
    if(u.q.length>1)T('Building '+(u.qi+1)+' of '+u.q.length,m.x+190,m.y+62,12,C.dim,'center','normal');
    bar(m.x+40,m.y+82,300,8,u.t/u.dur,'#b98f48');T(b.hours+' hours pass',m.x+190,m.y+112,12,C.dim,'center','normal');return;}
  const rows=[];u.res.forEach(r=>{rows.push({h:BT[G.town.bs[r.i].type].n});if(!r.items.length)rows.push({c:'#6a7074',s:'Nothing useful.'});r.items.forEach(it=>rows.push(it));});
  const cols=rows.length>11?2:1,per=Math.ceil(rows.length/cols),cw=cols>1?250:330,w=cw*cols+40,h=Math.min(VH-20,68+per*20+62),m=modalCard(w,h);
  TS(u.res.length>1?'SEARCH RESULTS':BT[G.town.bs[u.res[0].i].type].n,m.x+w/2,m.y+26,19,C.amber,'center');
  rows.forEach((r,k)=>{const cx=m.x+20+Math.floor(k/per)*cw,cy=m.y+56+(k%per)*20;
    if(r.h)T(r.h,cx,cy,13,INK.red,'left','marker');else{if(r.s!=='Nothing useful.')markerTick(cx+8,cy,8,INK.txt);T(r.s,cx+20,cy,12.5,r.s==='Nothing useful.'?INK.dim:INK.txt,'left','normal');}});
  const by=m.y+h-52;
  if(G.hours<=0)btn(m.x+w/2-100,by,200,40,'Night falls...',()=>{G.ui=null;toPrep();},{sz:16,c1:'#3e2e1e',c2:'#2c2116',line:C.amber,tc:C.amber});
  else btn(m.x+w/2-100,by,200,40,'OK',()=>{G.ui=null;},{sz:16});
}
function updateDay(dt){
  if(G.flash&&G.flash.t>0)G.flash.t-=dt;
  if(G.ui&&G.ui.k==='search'){G.ui.t+=dt;if(G.ui.t>=G.ui.dur)finishSearch();}
}

/* ---------- travel ---------- */
function renderTravel(){
  btns=[];const opts=G.route;drawTable();
  TS('CHOOSE YOUR ROUTE',VW/2,30,24,CREAM,'center');sprayLine(VW/2-120,48,VW/2+120,47,2,'rgba(184,64,44,.75)');
  T('Supplies: '+G.supplies+'     Day '+G.day+' of '+DAYS_LIMIT,VW/2,64,12,'#c8bc9e','center','normal');
  const cw=Math.min(300,(VW-PADL-PADR-24)/opts.length),tot=cw*opts.length+24*(opts.length-1),x0=(VW-tot)/2;
  opts.forEach((o,i)=>{const x=x0+i*(cw+24),y=80,h=266;paper(x,y,cw,h);tape(x+cw/2,y+2,50,(i?.06:-.06));PAPER=true;
    TS(o.n.toUpperCase(),x+cw/2,y+28,19,INK.txt,'center');
    wrap(o.d,cw-32,11,'normal').forEach((l,k)=>T(l,x+cw/2,y+52+k*14,11,INK.dim,'center','normal'));
    const rows=[['Road',o.trav+' days ('+o.trav+' supplies)',G.supplies<o.trav?INK.red:INK.txt],['Crowds',o.pop<1?'thin':o.pop>1.15?'heavy':'normal',INK.txt],['Shelter',INK&&INT[o.inside].where.replace(/^(a|an|the) /,''),INK.txt],['Barricade',o.bar+' HP',INK.txt],['Loot',(['','poor','fair','good','great','best'][o.tier]),INK.txt]];
    rows.forEach((r,k)=>{T(r[0],x+18,y+96+k*21,11,INK.dim,'left','normal');T(fitText(r[1],cw-110,12.5,'marker'),x+cw-18,y+96+k*21,12.5,r[2],'right','marker');});
    PAPER=false;const need=Math.max(0,o.trav-G.supplies),late=G.day+o.trav>DAYS_LIMIT;
    btn(x+18,y+h-56,cw-36,42,need?'Need '+need+' supplies':(late?'Too late':'Take this road'),()=>doTravel(o),{dis:need>0||late,sz:15,line:C.amber,sub:late&&!need?'arrive after day '+DAYS_LIMIT:''});});
  btn(PADL,VH-46,110,38,'Back',()=>setState('day'),{sz:14,kind:'tag'});
}

/* ---------- prepare for night: the shelter itself, traps laid on its floor ---------- */
function prepGeom(){const lw=270,fx=PADL+lw+12,fw=VW-PADR-fx,f=fw/VW;return{lw,fx,fw,f,fy:44,fh:VH*f};}
function renderPrep(){
  btns=[];validateLoad();drawTable();
  TS('NIGHT '+(G.town.nights+1)+'  -  PREPARE',PADL,22,20,'#d8a04a');T('Holed up in '+INT[G.town.inside].where+', '+G.town.n,VW-PADR,22,11,'#c8bc9e','right','normal');
  const P=prepGeom();let y=44;
  board(PADL,y,P.lw,VH-y-52,'wood');paper(PADL+8,y+10,P.lw-16,VH-y-74);ctx.fillStyle='#55585a';ctx.fillRect(PADL+P.lw/2-28,y+2,56,14);rivet(PADL+P.lw/2-22,y+9);rivet(PADL+P.lw/2+22,y+9);
  PAPER=true;T('Weapons - tap to change',PADL+18,y+28,12.5,INK.red,'left','marker');y+=40;
  const rows=[['You · main','you',0],['You · backup','you',1]];G.crew.forEach((c,i)=>rows.push([c.n,'crew',i]));
  const rh=Math.min(34,(VH-y-104)/rows.length);
  rows.forEach(r=>{const w=r[1]==='you'?G.load.you[r[2]]:G.load.crew[r[2]];
    PAPER=true;T(r[0],PADL+18,y+rh/2-1,12.5,r[1]==='you'?INK.red:INK.txt,'left','marker');PAPER=false;
    btn(PADL+108,y+1,P.lw-124,rh-6,w?WEAPONS[w].n:'(none)',()=>cycleSlot(r[1],r[2]),{sz:12,kind:'metal',tc:w?undefined:'#8a8478'});y+=rh;});PAPER=false;
  btn(PADL+30,VH-52-46,P.lw-60,30,'Auto assign',()=>{autoLoadout();sfx('tap');},{sz:12,kind:'tag'});
  const S=sceneFor(G.town.inside);
  board(P.fx-7,P.fy-7,P.fw+14,P.fh+14,'dark');
  ctx.save();ctx.beginPath();ctx.rect(P.fx,P.fy,P.fw,P.fh);ctx.clip();ctx.translate(P.fx,P.fy);ctx.scale(P.f,P.f);
  ctx.drawImage(S.bg,0,0,VW,VH);
  for(const t of G.placed)drawTrap(t.k,t.x,t.y,SY(t.y),true);
  const L=[];barricadeItems(L,G.town.barr,G.bar/G.town.barMax);staticDefenders(L,0);lanternItem(L,0);drawList(L);
  ctx.globalAlpha=.7;ctx.drawImage(S.lt,0,0,VW,VH);ctx.globalAlpha=1;lampGlow(0,1);
  ctx.restore();ctx.strokeStyle='rgba(0,0,0,.8)';ctx.lineWidth=1.5;ctx.strokeRect(P.fx,P.fy,P.fw,P.fh);
  paper(P.fx+P.fw/2-170,P.fy+P.fh-26,340,22);T('Tap the floor to lay a trap. Tap a trap to pick it up.',P.fx+P.fw/2,P.fy+P.fh-15,10.5,INK.txt,'center','normal');
  const kinds=['bear','mine','gas'],tw=(P.fw-16)/3,ty=P.fy+P.fh+12;
  kinds.forEach((k,i)=>{const left=trapLeft(k),sel=G.trapSel===k;btn(P.fx+i*(tw+8),ty,tw,38,TRAPS[k].n,()=>{G.trapSel=k;sfx('tap');},{sz:12.5,dis:G.traps[k]<=0,sub:left+' left',kind:'crate',tc:sel?'#f0c060':undefined});});
  btn(PADL,VH-46,110,38,'Back',()=>{setState('day');},{sz:14,dis:G.hours<=0,kind:'tag'});
  btn(VW-PADR-210,VH-46,210,40,'Begin the night',startNight,{sz:17,line:C.amber});
}
function prepDown(p){
  if(hitBtn(p))return;
  const P=prepGeom();if(p.x<P.fx||p.x>P.fx+P.fw||p.y<P.fy||p.y>P.fy+P.fh)return;
  const wx=(p.x-P.fx)/P.f,wy=(p.y-P.fy)/P.f;
  for(let i=G.placed.length-1;i>=0;i--){const t=G.placed[i];if(Math.hypot(t.x-wx,t.y-wy)<20){G.placed.splice(i,1);sfx('tap');return;}}
  if(!G.trapSel||trapLeft(G.trapSel)<=0)G.trapSel=['bear','mine','gas'].find(k=>trapLeft(k)>0)||null;
  if(G.trapSel&&wx>40&&wx<bxAt(wy)-46&&wy>=LANE_T&&wy<=LANE_B)placeTrap(G.trapSel,wx,wy);
}

/* ---------- dawn: grey light through the boards ---------- */
function renderDawn(){
  btns=[];const d=G.dawn,S=sceneFor(G.town.inside);
  ctx.drawImage(S.nt,0,0,VW,VH);
  const L=[];barricadeItems(L,G.town.barr,G.bar/G.town.barMax);staticDefenders(L,stateT);drawList(L);
  const g=ctx.createLinearGradient(0,0,0,VH);g.addColorStop(0,'rgba(150,140,130,.25)');g.addColorStop(1,'rgba(20,18,16,.5)');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);
  drawGrain();
  const m=modalCard(400,236,.15,40);
  TS('DAWN',m.x+200,m.y+30,26,INK.txt,'center');T('You made it through night '+d.n+'.',m.x+200,m.y+58,14,INK.red,'center','marker');
  d.lines.forEach((s,i)=>T(s,m.x+200,m.y+88+i*22,13,C.dim,'center','normal'));
  btn(m.x+100,m.y+236-56,200,42,'Start day '+G.day,()=>{setState('day');persist();},{sz:16,line:C.amber});
}
