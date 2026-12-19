/* ---------- run lifecycle ---------- */
function newGame(){G=newRun();M.runs++;hasSave=true;MAPCACHE=null;WMCACHE=null;setState('day');persist();}
function gameOver(reason){G.alive=false;G.reason=reason;setState('over');sfx('bad');N=null;try{localStorage.setItem(SAVE_KEY,JSON.stringify({M,run:null}));}catch(e){}hasSave=false;}

/* ---------- planning the day: tick buildings, set repair hours, then Go ---------- */
function mapTapIndex(i){const B=townMap(G.town).bld[i];if(!B||!MAPXF){G.tick=G.tick||[];const ix=G.tick.indexOf(i);if(ix>=0)G.tick.splice(ix,1);else if(!G.town.bs[i].searched&&G.town.bs[i].hours<=freeHours())G.tick.push(i);return;}const P=bldScreen(B,MAPXF);mapTap({x:P.x,y:P.y});}
function repairPlus(){if(G.ui)return;if(freeHours()<1){flash('No hours left to spend on repairs.');return;}if(G.repairH>=G.mats){flash('Not enough materials. Each hour of repair uses 1.');return;}if(G.repairH>=maxRepairH()){flash('That will fully repair the barricade.');return;}G.repairH++;sfx('bar');}
function repairMinus(){if(G.ui||G.repairH<=0)return;G.repairH--;sfx('tap');}
function flash(s){G.flash={t:1.6,s};sfx('bad');}
function pressGo(){
  if(G.ui)return;const free=freeHours();
  const useful=G.town.bs.some((b,i)=>!b.searched&&!G.tick.includes(i)&&b.hours<=free)||(G.repairH<maxRepairH()&&free>=1);
  if(free>=2&&useful){G.ui={k:'confirm',free};sfx('tap');return;}
  runDay();
}
function workDur(i){return .35+.07*G.town.bs[i].hours;}
function runDay(){
  const q=(G.tick||[]).filter(i=>!G.town.bs[i].searched);
  if(!q.length&&!G.repairH&&!G.fortPlan.length){G.ui=null;G.tick=[];toPrep();return;}
  G.ui={k:'work',q,qi:0,t:0,dur:q.length?workDur(q[0]):.8,res:[],rep:null,built:[],phase:q.length?'search':G.repairH?'repair':'build'};sfx(q.length?'door':'bar');
}
function updateWork(dt){const u=G.ui;u.t+=dt;if(u.t<u.dur)return;
  if(u.phase==='search'){const i=u.q[u.qi];u.res.push({i,items:searchOne(i)});u.qi++;
    if(u.qi<u.q.length){u.t=0;u.dur=workDur(u.q[u.qi]);sfx('door');return;}
    if(G.repairH){u.phase='repair';u.t=0;u.dur=.8;sfx('bar');return;}
    if(G.fortPlan.length){u.phase='build';u.t=0;u.dur=.8;sfx('bar');return;}}
  else if(u.phase==='repair'){u.rep=applyRepair(G.repairH);if(G.fortPlan.length){u.phase='build';u.t=0;u.dur=.8;sfx('bar');return;}}
  else u.built=applyForts();
  G.tick=[];G.repairH=0;G.phase='prep';const n=u.res.reduce((a,r)=>a+r.items.length,0);G.ui={k:'report',res:u.res,rep:u.rep,built:u.built||[]};sfx(n?'find':'tap');persist();
}
function runDayNow(){const q=(G.tick||[]).filter(i=>!G.town.bs[i].searched),res=q.map(i=>({i,items:searchOne(i)}));const rep=G.repairH?applyRepair(G.repairH):null,built=G.fortPlan.length?applyForts():[];G.tick=[];G.repairH=0;G.ui=null;G.phase='prep';return{res,rep,built};}
function searchOne(i){
  const b=G.town.bs[i],items=[];b.searched=true;
  if(b.locked){if(G.mats>=6){G.mats-=6;items.push(ln('mats','Cut the lock open: -6 materials',1));}else{addNoise(2);items.push(ln('ammo','Shot the lock open: +2 Noise',1));}}
  if(b.guard){const r=skirmish(.5);addNoise(1);if(r.win)items.push(ln('surv','Cleared the guards at the depot'));
    else{items.push(ln('surv','The guards drove you off',1));const l=lose('ammo',ri(10,18));if(l)items.push(l);const w=woundRandom();if(w)items.push(w);G.found+=items.length;addLog(BT[b.type].n+': driven off.');return items;}}
  let L=b.loot;if(hasR('bell')){L=mergeLoot(Object.assign({},L,{parts:L.parts.slice(),xs:L.xs.slice()}),rollLoot(b.type,G.town.tier));}
  const k=1+.25*(perkCount('scavenger')+clsCount('provider')),sc=hasR('scrap');
  if(L.food){const f=Math.round(L.food*k)+(perkCount('forager')?2*perkCount('forager'):0);G.food+=f;items.push({ic:'food',s:'+'+f+' food'});}
  if(L.mats){const m=Math.round(L.mats*k*(sc?1.3:1));G.mats+=m;items.push({ic:'mats',s:'+'+m+' materials'});}
  if(L.ammo){const a=Math.round(L.ammo*k*(sc?.8:1));G.ammo+=a;items.push({ic:'ammo',s:'+'+a+' ammo'});}
  if(L.surv){if(G.crew.length<maxCrew()){const s=makeSurvivor();G.crew.push(s);G.rescued++;items.push({ic:'surv',s:s.n+' joins ('+CLASSES[s.cls].n+'): '+s.perks.map(p=>PERKS[p].n).join(', ')});}
    else{G.food+=3;items.push({ic:'food',s:'A stranger shares 3 food (no room)'});}}
  if(L.wp){const id=L.fixed&&!G.weapons.includes(L.fixed)?L.fixed:pickWeapon(G.town.tier,G.weapons);if(id){addWeapon(id);items.push({ic:'wp',s:'Weapon: '+wLabel(id)});}else{G.ammo+=20;items.push({ic:'ammo',s:'+20 ammo (no new guns here)'});}}
  if(L.trap){const n=L.trap.n+(clsCount('trapper')?1:0);G.traps[L.trap.k]+=n;items.push({ic:'trap',s:n+' x '+TRAPS[L.trap.k].n});}
  for(const p of L.parts)items.push(partLine(p));
  if(L.round){G.rs[L.round.k]+=L.round.n;items.push({ic:'ammo',s:L.round.n+' '+ROUNDS[L.round.k].n.toLowerCase()+' rounds'});}
  for(const x of L.xs){G.xs[x.k]+=x.n;items.push({ic:'wp',s:x.n+' '+XNAME[x.k].toLowerCase()});}
  if(L.kit){G.kits[L.kit]++;items.push({ic:'wp',s:'Kit: '+KITS[L.kit].n});}
  if(L.relic){offerBoon(1);items.push({ic:'relic',s:'A relic lies in the vault'});}
  G.found+=items.length;addLog(BT[b.type].n+': '+(items.length?items.map(x=>x.s).join(', '):'nothing.'));
  return items;
}
function applyRepair(h){const use=Math.min(h,G.mats),hp=Math.min(G.town.barMax-G.bar,use*repairRate());G.mats-=use;G.bar=Math.min(G.town.barMax,G.bar+hp);addLog('Repaired the barricade (+'+Math.round(hp)+').');return{h:use,hp:Math.round(hp)};}

/* ---------- dawn: everyone eats ---------- */
function upkeep(){
  const lines=[],day=G.day;let food=G.food;
  if(hasR('rations')&&day%3===0)lines.push({ic:'food',s:'Iron rations: nobody has to eat today.'});
  else{
    if(food>=1){food--;G.hunger=0;}else G.hunger++;
    const leave=[];G.crew.forEach((c,i)=>{const n=eatsToday(c,day);if(!n)return;if(food>=n)food-=n;else leave.push(i);});
    if(hasR('mule')&&G.crew.length>=5&&food>=1)food--;
    const ate=G.food-food;G.food=food;lines.push({ic:'food',s:'The group ate '+ate+' food. '+G.food+' left.'});
    if(leave.length){const names=leave.map(i=>G.crew[i].n);removeCrew(leave);G.deserted+=names.length;lines.push({ic:'surv',s:'No food for '+names.join(' and ')+'. They left.',bad:1});addMorale(-10);}
    if(G.hunger>0){lines.push({ic:'food',s:G.hunger>=3?'You collapse from hunger.':'You went hungry ('+G.hunger+' of 3). Half the hours today.',bad:1});addMorale(-6);}
  }
  const med=clsCount('medic')>0||G.town.tags.includes('hospital');
  for(const c of G.crew)if(c.wound){if(med){c.wound=0;lines.push({ic:'surv',s:c.n+' has been patched up.'});}else if(--c.wound<=0)lines.push({ic:'surv',s:c.n+' has recovered.'});}
  if(clsCount('provider')&&moraleState()<2){addMorale(8);lines.push({ic:'food',s:'A hot meal lifts everyone\'s spirits.'});}
  if(moraleState()===0&&G.crew.length){const i=ri(0,G.crew.length-1),nm=G.crew[i].n;removeCrew([i]);G.deserted++;lines.push({ic:'surv',s:nm+' has had enough and walks out.',bad:1});}
  if(clsCount('mechanic')){for(const id of G.weapons)if(G.cond[id]!==undefined&&G.cond[id]<100)G.cond[id]=Math.min(100,G.cond[id]+35);}
  G.noise=Math.max(0,G.noise-1);G.lostHours=0;
  return lines;
}

/* ---------- day screen ---------- */
function resChip(x,y,w,h,ic,label,val,sub,col){plate(x,y,w,h);icon(ic,x+13,y+12,.9,'#cfc4a8');T(label,x+24,y+12,8.5,'#a8a294','left','normal');TS(String(val),x+9,y+h-12,17,col||CREAM,'left');if(sub)T(sub,x+w-8,y+h-11,8.5,'#c8b896','right','normal');}
function renderDay(){
  btns=[];const t=G.town;drawTable();
  if(G.repairH>maxRepairH())G.repairH=maxRepairH();
  board(-8,-4,VW+16,50,'dark');
  paper(PADL,5,122,36);tape(PADL+61,5,34,.08);
  TS('DAY '+G.day,PADL+8,25,22,INK.txt,'left',F_MARK);T('/'+DAYS_LIMIT,PADL+114,27,13,INK.dim,'right','marker');
  btn(PADL+132,9,70,30,'Menu',()=>{persist();setState('menu');},{sz:12,kind:'tag',dis:!!G.ui});
  const cx=VW/2+30;TS(t.n.toUpperCase(),cx,16,17,CREAM,'center');
  T(fitText(G.log[G.log.length-1]||'',VW-2*(PADL+215),11,'normal'),cx,35,11,'#b8aa8c','center','normal');
  {const free=freeHours(),x=VW-PADR;T('HOURS FREE',x,12,9.5,'#b8aa8c','right','normal');const w2=TS('/'+dayHours(),x,29,16,'#a89a7e','right');TS(String(free),x-w2-2,28,26,free<=1?'#d06a50':CREAM,'right');
    if(G.hunger>0)T('hungry: half hours',x-90,29,9.5,'#d06a50','right','normal');}
  const panelW=196,px=VW-PADR-panelW,mx=PADL,mw=px-14-PADL;
  drawTownMap(mx,54,mw,VH-60);
  board(px,52,panelW,VH-56,'dark');
  const cw=(panelW-24)/2,fd=foodDays(),need=eatersOn(G.day+1);
  const fast=G.crew.filter(c=>c.perks&&c.perks.includes('frugal')&&(G.day+1)%2===0);
  resChip(px+8,58,cw,40,'food','FOOD',G.food,'-'+need+'/day',G.food<need?'#d06a50':CREAM);
  resChip(px+16+cw,58,cw,40,'surv','GROUP',partySize(),fast.length?(fast.length>1?fast.length+' fast':fitText(fast[0].n,52,8.5,'normal')+' fasts'):'');
  resChip(px+8,102,cw,40,'mats','MATERIALS',G.mats,'');
  resChip(px+16+cw,102,cw,40,'ammo','AMMO',Math.floor(G.ammo),'');
  T('BARRICADE (tap)',px+10,153,10,'#b8aa8c','left','normal');
  const add=Math.min(t.barMax-G.bar,G.repairH*repairRate());
  T(Math.ceil(G.bar)+(add?' +'+add:'')+' / '+t.barMax,px+panelW-10,153,11,G.bar<t.barMax*.4?'#d06a50':CREAM,'right','normal');
  bar(px+10,161,panelW-20,9,G.bar/t.barMax,G.bar/t.barMax>.4?'#9c7a40':C.red);btns.push({x:px+6,y:144,w:panelW-12,h:34,fn:()=>{if(!G.ui)G.ui={k:'fort'};}});
  if(add){ctx.fillStyle='rgba(210,170,90,.45)';ctx.fillRect(px+10+(panelW-20)*G.bar/t.barMax,161,(panelW-20)*add/t.barMax,9);}
  // repair hours: bottle-cap steppers
  T('REPAIR',px+10,192,11,'#d8ccb0','left','stencil');
  btn(px+82,178,28,28,'-',repairMinus,{kind:'cap',dis:!!G.ui||G.repairH<=0,sz:16});
  TS(G.repairH+'h',px+128,193,16,G.repairH?'#e0b060':'#8a8070','center');
  btn(px+146,178,28,28,'+',repairPlus,{kind:'cap',dis:!!G.ui||G.bar>=t.barMax,sz:16});
  T(G.bar>=t.barMax?'barricade is solid':G.mats<1?'no materials to repair with':G.repairH?'uses '+G.repairH+' material'+(G.repairH>1?'s':'')+', '+repairRate()+' HP each':repairRate()+' HP per hour, 1 material each',px+10,217,9.5,'#a89a7e','left','normal');
  const tk=(G.tick||[]).filter(i=>!t.bs[i].searched);G.tick=tk;
  const plan=[];if(tk.length)plan.push(tk.length+' search'+(tk.length>1?'es':'')+' ('+tickedHours()+'h)');if(G.repairH)plan.push('repair ('+G.repairH+'h)');if(G.fortPlan.length)plan.push(G.fortPlan.map(k=>FORTS[k].n.toLowerCase()).join(', '));
  T('PLAN',px+10,238,11,'#d8ccb0','left','stencil');wrap(plan.length?plan.join(', '):'nothing yet - tick buildings on the map',panelW-20,10,'normal').slice(0,2).forEach((l,k)=>T(l,px+10,253+k*13,10,plan.length?CREAM:'#8a8070','left','normal'));
  if(G.food<need)T('Not enough food for tomorrow!',px+10,285,10,'#e07050','left','normal');
  else T('Food lasts '+fd+' day'+(fd===1?'':'s'),px+10,285,10,'#a89a7e','left','normal');
  T('Noise',px+10,300,10,'#a89a7e','left','normal');for(let i=0;i<3;i++){ctx.fillStyle=i<G.noise?'#c8583c':'rgba(255,255,255,.12)';ctx.fillRect(px+44+i*9,294,7,11);}
  {const ms=moraleState();T(MORALE[ms]+' morale',px+panelW-10,300,10,ms===2?CREAM:ms===1?'#d8a04a':'#d06a50','right','normal');}
  G.relics.forEach((id,k)=>{const rx=px+10+k*29,ry=313;plate(rx,ry,25,25);T(RELICS[id].n[0],rx+12.5,ry+13.5,13,RELICS[id].curse?'#d8a050':CREAM,'center','stencil');btns.push({x:rx,y:ry,w:25,h:25,fn:()=>{if(!G.ui)G.ui={k:'relics'};}});});
  btn(px+8,VH-58,panelW-16,48,'Go to next night',pressGo,{line:C.amber,sz:16,sub:plan.length?'carry out the plan':'rest until dark',dis:!!G.ui});
  if(!G.ui&&!tk.length&&!G.repairH&&t.bs.some(b=>!b.searched)&&stateT<8){paper(mx+mw/2-160,VH-40,320,26);T('Tap buildings to tick them for searching',mx+mw/2,VH-26,11.5,INK.txt,'center','normal');}
  if(G.flash&&G.flash.t>0){paper(mx+mw/2-210,VH-46,420,32,'#e2c9b0');T(fitText(G.flash.s,400,12,'normal'),mx+mw/2,VH-29,12,INK.red,'center','normal');}
  if(G.ui)renderModal();
}
function itemRow(it,x,y,w){icon(it.ic,x+7,y,1,it.bad?INK.red:INK.txt);T(fitText(it.s,w-22,12,'normal'),x+20,y,12,it.bad?INK.red:INK.txt,'left','normal');}
function renderEvent(u){
  const E=EV[u.id],ops=u.st==='ask'?evOpts(u):[],bh=ops.length>4?32:38,gap=ops.length>4?4:6,w=440,txt=wrap(E.x,w-50,11.5,'normal'),pre=u.pre||[];
  const h=Math.min(VH-6,70+txt.length*15+(pre.length?pre.length*18+10:0)+(u.st==='ask'?ops.length*(bh+gap)+8:Math.max(1,u.lines.length)*20+64)),m=modalCard(w,h);
  const tt=E.t.toUpperCase();TS(tt,m.x+w/2,m.y+26,fitText(tt,w-30,18,'stencil')===tt?18:15,INK.txt,'center');
  txt.forEach((l,k)=>T(l,m.x+w/2,m.y+52+k*15,11.5,INK.dim,'center','normal'));
  let y=m.y+56+txt.length*15;
  if(pre.length){pre.forEach(l=>{itemRow(l,m.x+40,y+8,w-80);y+=18;});y+=8;}
  if(u.st==='ask'){ops.forEach((o,i)=>{const why=o.dis&&o.dis(),od=hasR('coin')&&o.o?(typeof o.o==='function'?o.o():o.o):'';
    btn(m.x+20,y,w-40,bh,o.t,()=>evChoose(i),{sz:13,dis:!!why,sub:fitText(why||((od?od+' - ':'')+o.s),w-80,10,'normal'),kind:o.safe?'tag':'plank'});y+=bh+gap;});}
  else{if(!u.lines.length)T('Nothing comes of it.',m.x+w/2,y+10,12,INK.dim,'center','normal');u.lines.forEach(l=>{itemRow(l,m.x+40,y+10,w-80);y+=20;});
    btn(m.x+w/2-90,m.y+h-52,180,40,'Continue',()=>{G.ui=null;},{sz:15,line:C.amber});}
}
function renderBoon(u){
  const w=590,h=262,m=modalCard(w,h),cw=(w-60)/3;
  TS('A RELIC',m.x+w/2,m.y+26,20,INK.txt,'center');T('Choose one to carry. It stays with you for the rest of the run.',m.x+w/2,m.y+48,11,INK.dim,'center','normal');
  u.opts.forEach((id,i)=>{const R=RELICS[id],x=m.x+20+i*(cw+10),y=m.y+64;
    ctx.fillStyle='rgba(70,48,24,.1)';ctx.fillRect(x,y,cw,128);ctx.strokeStyle='rgba(60,40,20,.4)';ctx.lineWidth=1;ctx.strokeRect(x,y,cw,128);
    T(fitText(R.n,cw-12,14,'marker'),x+cw/2,y+17,14,R.curse?INK.red:INK.txt,'center','marker');
    wrap(R.d,cw-18,10.5,'normal').slice(0,4).forEach((l,k)=>T(l,x+cw/2,y+40+k*13,10.5,INK.txt,'center','normal'));
    if(R.c)wrap('Cost: '+R.c,cw-18,10,'normal').slice(0,2).forEach((l,k)=>T(l,x+cw/2,y+100+k*12,10,INK.red,'center','normal'));
    btn(x+10,y+134,cw-20,34,'Take it',()=>takeRelic(id),{sz:13,line:C.amber});});
  btn(m.x+w-92,m.y+8,78,28,'Skip',()=>{G.ui=null;},{sz:12,kind:'tag'});
}
function renderRelics(){
  const n=G.relics.length,h=96+Math.max(1,n)*34,m=modalCard(430,h);TS('RELICS',m.x+215,m.y+28,20,INK.txt,'center');
  if(!n)T('You carry none yet. Bunkers, depots, bosses and traders hold them.',m.x+215,m.y+64,11,INK.dim,'center','normal');
  G.relics.forEach((id,k)=>{const R=RELICS[id],y=m.y+60+k*34;T(R.n,m.x+24,y,13,R.curse?INK.red:INK.txt,'left','marker');T(fitText(R.d+(R.c?'  ['+R.c+']':''),380,10.5,'normal'),m.x+24,y+15,10.5,INK.dim,'left','normal');});
  btn(m.x+155,m.y+h-50,120,38,'Close',()=>{G.ui=null;},{sz:14,kind:'tag'});
}
function renderModal(){
  const u=G.ui;if(u.k==='event')return renderEvent(u);if(u.k==='boon')return renderBoon(u);if(u.k==='relics')return renderRelics();if(u.k==='fort')return renderFort();if(u.k==='level')return renderLevel(u);
  if(u.k==='confirm'){const m=modalCard(380,178);
    TS('DAYLIGHT LEFT',m.x+190,m.y+32,20,INK.txt,'center');
    T('You still have '+u.free+' hours free.',m.x+190,m.y+62,13,INK.txt,'center','normal');T('Spend them, or let night fall?',m.x+190,m.y+80,13,INK.dim,'center','normal');
    btn(m.x+20,m.y+110,150,44,'Keep planning',()=>{G.ui=null;},{sz:14,kind:'tag'});
    btn(m.x+186,m.y+108,176,48,'Let night fall',()=>{G.ui=null;runDay();},{sz:15,line:C.amber});return;}
  if(u.k==='work'){const m=modalCard(380,140),rep=u.phase==='repair'||u.phase==='build';
    const b=rep?null:G.town.bs[u.q[Math.min(u.qi,u.q.length-1)]];
    TS(u.phase==='build'?'Building fortifications...':rep?'Repairing the barricade...':'Searching the '+BT[b.type].n.toLowerCase()+'...',m.x+190,m.y+38,17,INK.txt,'center');
    if(!rep&&u.q.length>1)T('Building '+(u.qi+1)+' of '+u.q.length,m.x+190,m.y+62,12,INK.dim,'center','normal');
    bar(m.x+40,m.y+82,300,8,u.t/u.dur,'#9a7a40');T(u.phase==='build'?'Hammering and wiring':rep?G.repairH+' hours of hammering':b.hours+' hours pass',m.x+190,m.y+110,12,INK.dim,'center','normal');return;}
  if(u.k==='arrive'){const h=122+u.lines.length*22,m=modalCard(410,h);
    TS('ARRIVED',m.x+205,m.y+30,24,INK.txt,'center');T(G.town.n,m.x+205,m.y+56,15,INK.red,'center','marker');
    u.lines.forEach((s,i)=>T(fitText(s,380,12,'normal'),m.x+205,m.y+82+i*20,12,INK.dim,'center','normal'));
    btn(m.x+125,m.y+h-50,160,40,'Look around',()=>{G.ui=null;},{sz:15});return;}
  // end of day report
  const rows=[];u.res.forEach(r=>{rows.push({h:BT[G.town.bs[r.i].type].n});if(!r.items.length)rows.push({ic:'none',s:'Nothing useful.'});r.items.forEach(it=>rows.push(it));});
  if(u.rep||(u.built&&u.built.length)){rows.push({h:'Barricade'});if(u.rep)rows.push({ic:'hp',s:'+'+u.rep.hp+' HP for '+u.rep.h+' material'+(u.rep.h>1?'s':'')});for(const n of(u.built||[]))rows.push({ic:'hp',s:'Built: '+n});}
  const cols=rows.length>11?2:1,per=Math.ceil(rows.length/cols),cw=cols>1?260:340,w=cw*cols+40,h=Math.min(VH-16,70+per*19+62),m=modalCard(w,h);
  TS('END OF THE DAY',m.x+w/2,m.y+26,19,INK.txt,'center');
  rows.forEach((r,k)=>{const x=m.x+20+Math.floor(k/per)*cw,y=m.y+56+(k%per)*19;if(r.h)T(r.h,x,y,13,INK.red,'left','marker');else if(r.ic==='none')T(r.s,x+20,y,12,INK.dim,'left','normal');else itemRow(r,x,y,cw-10);});
  btn(m.x+w/2-100,m.y+h-54,200,44,'Ready the night',()=>{G.ui=null;toPrep();},{sz:15,line:C.amber});
}
function updateDay(dt){
  if(G.flash&&G.flash.t>0)G.flash.t-=dt;
  pumpEvents();
  if(G.ui&&G.ui.k==='work')updateWork(dt);
}

/* ---------- dawn: grey light through the boards ---------- */
function renderDawn(){
  btns=[];const d=G.dawn,S=sceneFor(G.town.inside);
  ctx.drawImage(S.nt,0,0,VW,VH);
  const L=[];barricadeItems(L,G.town.barr,G.bar/G.town.barMax);staticDefenders(L,stateT);drawList(L);
  const g=ctx.createLinearGradient(0,0,0,VH);g.addColorStop(0,'rgba(150,140,130,.25)');g.addColorStop(1,'rgba(20,18,16,.5)');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);
  drawGrain();
  const h=Math.min(VH-20,120+d.lines.length*21),w=440,m=modalCard(w,h,.15,10);
  TS('DAWN',m.x+w/2,m.y+28,24,INK.txt,'center');T('You made it through night '+d.n+'.',m.x+w/2,m.y+54,14,INK.red,'center','marker');
  d.lines.forEach((r,i)=>{if(typeof r==='string')T(r,m.x+w/2,m.y+80+i*21,12,INK.dim,'center','normal');else itemRow(r,m.x+40,m.y+80+i*21,w-60);});
  btn(m.x+w/2-100,m.y+h-50,200,42,'Start day '+G.day,()=>{setState('day');persist();},{sz:16,line:C.amber});
}
function renderLevel(u){const c=G.crew.find(x=>x.n===u.n),m=modalCard(420,200);if(!c){G.ui=null;return;}
  TS('LEVEL UP',m.x+210,m.y+28,22,INK.txt,'center');T(c.n+' ('+CLASSES[c.cls].n+') is now level '+(c.lv+1)+'.',m.x+210,m.y+54,13,INK.red,'center','marker');
  btn(m.x+20,m.y+76,380,40,CLASS_UP[0],()=>pickUp(c,'dmg'),{sz:12});btn(m.x+20,m.y+122,380,40,CLASSES[c.cls].a+': twice a night',()=>pickUp(c,'twice'),{sz:12});}
function pickUp(c,k){c.lv++;c.ups.push(k);G.ui=null;sfx('find');persist();}
