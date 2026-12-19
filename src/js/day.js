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

function chip(x,y,w,h,label,val,col){rr(x,y,w,h,7);ctx.fillStyle=C.panel2;ctx.fill();T(label,x+9,y+h/2,10.5,C.dim,'left','normal');T(String(val),x+w-9,y+h/2+1,18,col||C.txt,'right');}
function renderDay(){
  btns=[];const t=G.town;
  ctx.fillStyle='#101315';ctx.fillRect(0,0,VW,VH);
  const tb=ctx.createLinearGradient(0,0,0,46);tb.addColorStop(0,'#1d2226');tb.addColorStop(1,'#14181b');ctx.fillStyle=tb;ctx.fillRect(0,0,VW,46);ctx.fillStyle='#000';ctx.fillRect(0,46,VW,1.5);
  TS('DAY '+G.day,PADL,22,22,C.amber);T('of '+DAYS_LIMIT,PADL+72,24,12,C.dim,'left','normal');
  T(t.n,VW/2,16,18,C.txt,'center');{let s=G.log[G.log.length-1]||'';const mxw=VW-2*Math.max(PADL+120,PADR+180);ctx.font='normal 11px '+FONT;if(ctx.measureText(s).width>mxw){while(s.length>4&&ctx.measureText(s+'...').width>mxw)s=s.slice(0,-1);s+='...';}T(s,VW/2,35,11,C.dim,'center','normal');}
  T(G.hours+'h of daylight',VW-PADR,15,13,G.hours<=3?C.red:C.txt,'right');
  for(let i=0;i<12;i++){ctx.fillStyle=i<G.hours?'#b98f48':'#262d31';rr(VW-PADR-166+i*14,27,10,9,2);ctx.fill();}
  const panelW=196,px=VW-PADR-panelW,mx=PADL,mw=px-12-PADL;
  drawTownMap(mx,54,mw,VH-60);
  rr(px,54,panelW,VH-60,10);ctx.fillStyle=C.panel;ctx.fill();ctx.strokeStyle='#242b30';ctx.lineWidth=1.5;ctx.stroke();
  const cw=(panelW-24)/2;
  chip(px+8,62,cw,30,'SUPPLIES',G.supplies,G.supplies<=0?C.red:C.green);chip(px+16+cw,62,cw,30,'CREW',G.crew.length+'/'+MAX_CREW);
  chip(px+8,98,cw,30,'GUNS',G.weapons.length);chip(px+16+cw,98,cw,30,'TRAPS',G.traps.bear+G.traps.mine+G.traps.gas);
  T('BARRICADE',px+10,144,10.5,C.dim,'left','normal');T(Math.ceil(G.bar)+' / '+t.barMax,px+panelW-10,144,12,G.bar<t.barMax*.4?C.red:C.txt,'right');
  bar(px+10,153,panelW-20,8,G.bar/t.barMax,G.bar/t.barMax>.4?'#a8884e':C.red);
  T('Shelter: '+INT[t.inside].where,px+10,168,10.5,C.dim,'left','normal');
  const tk=(G.tick||[]).filter(i=>!t.bs[i].searched);G.tick=tk;const th=tickedHours(),rep=7+3*G.crew.length;
  btn(px+10,180,panelW-20-(tk.length?42:0),40,tk.length?'Search '+tk.length+' ticked':'Search',searchTicked,{dis:!!G.ui||!tk.length||th>G.hours,c1:tk.length?'#4a3220':undefined,c2:tk.length?'#332216':undefined,line:tk.length?C.amber:undefined,tc:tk.length?C.amber:undefined,sz:15,sub:tk.length?th+'h of '+G.hours+'h':'tick buildings on the map'});
  if(tk.length)btn(px+panelW-46,180,36,40,'×',()=>{G.tick=[];sfx('tap');},{sz:18});
  btn(px+10,226,panelW-20,34,'Repair (1h)',repairHour,{dis:!!G.ui||G.hours<1||G.bar>=t.barMax,sub:G.bar>=t.barMax?'':'+'+rep+' HP',sz:14});
  btn(px+10,266,panelW-20,40,G.hours<=0?'Night falls':'Prepare for night',toPrep,{c1:'#3e2e1e',c2:'#2c2116',line:C.amber,tc:C.amber,sz:15,sub:G.hours>0?'skips '+G.hours+'h':'',dis:!!G.ui});
  const nx=STAGES[t.stage+1];
  if(nx)btn(px+10,312,panelW-20,34,'Travel on...',toTravel,{sz:14,dis:!!G.ui,sub:nx.length>1?'choose a route':nx[0].trav+' days'});
  btn(px+10,VH-44,panelW-20,32,'Menu',()=>{persist();setState('menu');},{sz:13,dis:!!G.ui});
  if(!G.ui&&!(G.tick||[]).length&&G.hours>0&&t.bs.some(b=>!b.searched)&&stateT<6){rr(mx+mw/2-150,VH-34,300,22,6);ctx.fillStyle='rgba(8,10,12,.75)';ctx.fill();T('Tap buildings to tick them for searching',mx+mw/2,VH-23,11,C.dim,'center','normal');}
  if(G.flash&&G.flash.t>0){rr(mx+mw/2-190,VH-50,380,30,8);ctx.fillStyle='rgba(100,30,22,.95)';ctx.fill();T(G.flash.s,mx+mw/2,VH-35,13,C.txt,'center');}
  if(G.ui)renderModal();
}
function modalCard(w,h,dim,yOff){btns.push({x:0,y:0,w:VW,h:VH,fn:()=>{}});ctx.fillStyle='rgba(0,0,0,'+(dim===undefined?.65:dim)+')';ctx.fillRect(0,0,VW,VH);const x=(VW-w)/2,y=(VH-h)/2+(yOff||0);rr(x,y,w,h,12);const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#232a2f');g.addColorStop(1,'#171c20');ctx.fillStyle=g;ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#3c474e';ctx.stroke();return{x,y};}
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
    if(r.h)T(r.h.toUpperCase(),cx,cy,10.5,C.dim);else{ctx.fillStyle=r.c;ctx.fillRect(cx+4,cy-3.5,7,7);T(r.s,cx+18,cy,13.5,C.txt,'left','normal');}});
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
  btns=[];const opts=G.route;
  const g=ctx.createLinearGradient(0,0,0,VH);g.addColorStop(0,'#1a1f21');g.addColorStop(1,'#0d1012');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);
  TS('CHOOSE YOUR ROUTE',VW/2,32,24,C.amber,'center');
  T('Supplies: '+G.supplies+'     Day '+G.day+' of '+DAYS_LIMIT,VW/2,58,14,C.txt,'center');
  const cw=Math.min(300,(VW-PADL-PADR-24)/opts.length),tot=cw*opts.length+24*(opts.length-1),x0=(VW-tot)/2;
  opts.forEach((o,i)=>{const x=x0+i*(cw+24),y=76,h=272;rr(x,y,cw,h,12);ctx.fillStyle=C.panel;ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#323c42';ctx.stroke();
    TS(o.n,x+cw/2,y+28,22,C.txt,'center');
    wrap(o.d,cw-32,12.5).forEach((l,k)=>T(l,x+cw/2,y+56+k*16,12.5,C.dim,'center','normal'));
    const rows=[['Road',o.trav+' days  ('+o.trav+' supplies)',G.supplies<o.trav?C.red:C.txt],['Crowds',o.pop<1?'Thin':o.pop>1.15?'Heavy':'Normal',C.txt],['Shelter',INT[o.inside].where.replace(/^(a|an|the) /,''),C.txt],['Barricade',o.bar+' HP',C.txt],['Loot tier',String(o.tier),C.txt]];
    rows.forEach((r,k)=>{T(r[0],x+18,y+100+k*21,12.5,C.dim,'left','normal');T(r[1],x+cw-18,y+100+k*21,13,r[2],'right');});
    const need=Math.max(0,o.trav-G.supplies),late=G.day+o.trav>DAYS_LIMIT;
    btn(x+18,y+h-56,cw-36,42,need?'Need '+need+' more supplies':(late?'Too late':'Go'),()=>doTravel(o),{dis:need>0||late,sz:15,c1:'#3e2e1e',c2:'#2c2116',line:C.amber,tc:C.amber,sub:late&&!need?'arrive after day '+DAYS_LIMIT:''});});
  btn(PADL,VH-46,110,36,'Back',()=>setState('day'),{sz:14});
}

/* ---------- prepare for night: the shelter itself, traps laid on its floor ---------- */
function prepGeom(){const lw=270,fx=PADL+lw+12,fw=VW-PADR-fx,f=fw/VW;return{lw,fx,fw,f,fy:44,fh:VH*f};}
function renderPrep(){
  btns=[];validateLoad();ctx.fillStyle='#0f1214';ctx.fillRect(0,0,VW,VH);
  TS('NIGHT '+(G.town.nights+1)+'  ·  PREPARE',PADL,22,20,C.amber);T('Holed up in '+INT[G.town.inside].where+', '+G.town.n,VW-PADR,22,12,C.dim,'right','normal');
  const P=prepGeom();let y=44;
  rr(PADL,y,P.lw,VH-y-54,10);ctx.fillStyle=C.panel;ctx.fill();
  T('WEAPONS  (tap to change)',PADL+10,y+13,10.5,C.dim,'left','normal');y+=24;
  const rows=[['You · main','you',0],['You · backup','you',1]];G.crew.forEach((c,i)=>rows.push([c.n,'crew',i]));
  const rh=Math.min(36,(VH-y-96)/rows.length);
  rows.forEach(r=>{const w=r[1]==='you'?G.load.you[r[2]]:G.load.crew[r[2]];
    T(r[0],PADL+12,y+rh/2-1,12.5,r[1]==='you'?C.amber:C.txt,'left','bold');
    btn(PADL+104,y,P.lw-114,rh-4,w?WEAPONS[w].n:'(none)',()=>cycleSlot(r[1],r[2]),{sz:13,tc:w?C.txt:C.dim});y+=rh;});
  btn(PADL+10,VH-54-36,P.lw-20,28,'Auto assign',()=>{autoLoadout();sfx('tap');},{sz:12});
  const S=sceneFor(G.town.inside);
  ctx.save();rr(P.fx,P.fy,P.fw,P.fh,10);ctx.clip();ctx.translate(P.fx,P.fy);ctx.scale(P.f,P.f);
  ctx.drawImage(S.bg,0,0,VW,VH);
  for(const t of G.placed)drawTrap(t.k,t.x,t.y,SY(t.y),true);
  const L=[];barricadeItems(L,G.town.barr,G.bar/G.town.barMax);staticDefenders(L,0);lanternItem(L,0);drawList(L);
  ctx.globalAlpha=.7;ctx.drawImage(S.lt,0,0,VW,VH);ctx.globalAlpha=1;lampGlow(0,1);
  ctx.restore();ctx.lineWidth=1.5;ctx.strokeStyle='#3c474e';rr(P.fx,P.fy,P.fw,P.fh,10);ctx.stroke();
  rr(P.fx+8,P.fy+P.fh-24,P.fw-16,18,5);ctx.fillStyle='rgba(8,10,12,.7)';ctx.fill();T('Tap the floor to lay a trap. Tap a trap to pick it up.',P.fx+P.fw/2,P.fy+P.fh-15,11,C.dim,'center','normal');
  const kinds=['bear','mine','gas'],tw=(P.fw-16)/3,ty=P.fy+P.fh+8;
  kinds.forEach((k,i)=>{const left=trapLeft(k),sel=G.trapSel===k;btn(P.fx+i*(tw+8),ty,tw,38,TRAPS[k].n,()=>{G.trapSel=k;sfx('tap');},{sz:12.5,dis:G.traps[k]<=0,sub:left+' left',line:sel?C.amber:C.line,c1:sel?'#3e2e1e':undefined,c2:sel?'#2c2116':undefined});});
  btn(PADL,VH-46,110,38,'Back',()=>{setState('day');},{sz:14,dis:G.hours<=0});
  btn(VW-PADR-210,VH-46,210,40,'Begin the night',startNight,{sz:18,c1:'#4a3220',c2:'#332216',line:C.amber,tc:C.amber});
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
  TS('DAWN',m.x+200,m.y+30,26,C.amber,'center');T('You made it through night '+d.n+'.',m.x+200,m.y+58,14,C.txt,'center');
  d.lines.forEach((s,i)=>T(s,m.x+200,m.y+88+i*22,13,C.dim,'center','normal'));
  btn(m.x+100,m.y+236-56,200,42,'Start day '+G.day,()=>{setState('day');persist();},{sz:17,c1:'#3e2e1e',c2:'#2c2116',line:C.amber,tc:C.amber});
}
