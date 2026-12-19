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
  if(!q.length&&!G.repairH){G.ui=null;G.tick=[];toPrep();return;}
  G.ui={k:'work',q,qi:0,t:0,dur:q.length?workDur(q[0]):.8,res:[],rep:null,phase:q.length?'search':'repair'};sfx(q.length?'door':'bar');
}
function updateWork(dt){const u=G.ui;u.t+=dt;if(u.t<u.dur)return;
  if(u.phase==='search'){const i=u.q[u.qi];u.res.push({i,items:searchOne(i)});u.qi++;
    if(u.qi<u.q.length){u.t=0;u.dur=workDur(u.q[u.qi]);sfx('door');return;}
    if(G.repairH){u.phase='repair';u.t=0;u.dur=.8;sfx('bar');return;}}
  else u.rep=applyRepair(G.repairH);
  G.tick=[];G.repairH=0;G.phase='prep';const n=u.res.reduce((a,r)=>a+r.items.length,0);G.ui={k:'report',res:u.res,rep:u.rep};sfx(n?'find':'tap');persist();
}
function runDayNow(){const q=(G.tick||[]).filter(i=>!G.town.bs[i].searched),res=q.map(i=>({i,items:searchOne(i)}));const rep=G.repairH?applyRepair(G.repairH):null;G.tick=[];G.repairH=0;G.ui=null;G.phase='prep';return{res,rep};}
function searchOne(i){
  const b=G.town.bs[i],L=b.loot,items=[],k=1+.25*perkCount('scavenger');
  b.searched=true;
  if(L.food){const f=Math.round(L.food*k)+2*perkCount('forager');G.food+=f;items.push({ic:'food',s:'+'+f+' food'});}
  if(L.mats){const m=Math.round(L.mats*k);G.mats+=m;items.push({ic:'mats',s:'+'+m+' materials'});}
  if(L.ammo){const a=Math.round(L.ammo*k);G.ammo+=a;items.push({ic:'ammo',s:'+'+a+' ammo'});}
  if(L.surv){if(G.crew.length<MAX_CREW){const s=makeSurvivor();G.crew.push(s);G.rescued++;items.push({ic:'surv',s:s.n+' joins: '+s.perks.map(p=>PERKS[p].n).join(', ')});}
    else{G.food+=3;items.push({ic:'food',s:'A stranger shares 3 food (no room)'});}}
  if(L.wp){const id=L.fixed&&!G.weapons.includes(L.fixed)?L.fixed:pickWeapon(G.town.tier,G.weapons);if(id){G.weapons.push(id);(G.newW=G.newW||[]).push(id);items.push({ic:'wp',s:'Weapon: '+WEAPONS[id].n});}else{G.ammo+=20;items.push({ic:'ammo',s:'+20 ammo (no new guns here)'});}}
  if(L.trap){const n=L.trap.n+perkCount('trapper');G.traps[L.trap.k]+=n;items.push({ic:'trap',s:n+' x '+TRAPS[L.trap.k].n});}
  G.found+=items.length;addLog(BT[b.type].n+': '+(items.length?items.map(x=>x.s).join(', '):'nothing.'));
  return items;
}
function applyRepair(h){const use=Math.min(h,G.mats),hp=Math.min(G.town.barMax-G.bar,use*repairRate());G.mats-=use;G.bar=Math.min(G.town.barMax,G.bar+hp);addLog('Repaired the barricade (+'+Math.round(hp)+').');return{h:use,hp:Math.round(hp)};}

/* ---------- dawn: everyone eats ---------- */
function upkeep(){
  const lines=[];let food=G.food;
  if(food>=1){food--;G.hunger=0;}else G.hunger++;
  const leave=[];G.crew.forEach((c,i)=>{if(c.perks&&c.perks.includes('frugal')&&G.day%2===0)return;if(food>=1)food--;else leave.push(i);});
  const ate=G.food-food;G.food=food;lines.push({ic:'food',s:'The group ate '+ate+' food. '+G.food+' left.'});
  if(leave.length){const names=leave.map(i=>G.crew[i].n);removeCrew(leave);G.deserted+=names.length;lines.push({ic:'surv',s:'No food for '+names.join(' and ')+'. They left.',bad:1});}
  if(G.hunger>0)lines.push({ic:'food',s:G.hunger>=3?'You collapse from hunger.':'You went hungry ('+G.hunger+' of 3). Half the hours today.',bad:1});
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
  T('BARRICADE',px+10,153,10,'#b8aa8c','left','normal');
  const add=Math.min(t.barMax-G.bar,G.repairH*repairRate());
  T(Math.ceil(G.bar)+(add?' +'+add:'')+' / '+t.barMax,px+panelW-10,153,11,G.bar<t.barMax*.4?'#d06a50':CREAM,'right','normal');
  bar(px+10,161,panelW-20,9,G.bar/t.barMax,G.bar/t.barMax>.4?'#9c7a40':C.red);
  if(add){ctx.fillStyle='rgba(210,170,90,.45)';ctx.fillRect(px+10+(panelW-20)*G.bar/t.barMax,161,(panelW-20)*add/t.barMax,9);}
  // repair hours: bottle-cap steppers
  T('REPAIR',px+10,192,11,'#d8ccb0','left','stencil');
  btn(px+82,178,28,28,'-',repairMinus,{kind:'cap',dis:!!G.ui||G.repairH<=0,sz:16});
  TS(G.repairH+'h',px+128,193,16,G.repairH?'#e0b060':'#8a8070','center');
  btn(px+146,178,28,28,'+',repairPlus,{kind:'cap',dis:!!G.ui||G.bar>=t.barMax,sz:16});
  T(G.bar>=t.barMax?'barricade is solid':G.mats<1?'no materials to repair with':G.repairH?'uses '+G.repairH+' material'+(G.repairH>1?'s':'')+', '+repairRate()+' HP each':repairRate()+' HP per hour, 1 material each',px+10,217,9.5,'#a89a7e','left','normal');
  const tk=(G.tick||[]).filter(i=>!t.bs[i].searched);G.tick=tk;
  const plan=[];if(tk.length)plan.push(tk.length+' search'+(tk.length>1?'es':'')+' ('+tickedHours()+'h)');if(G.repairH)plan.push('repair ('+G.repairH+'h)');
  T('PLAN',px+10,238,11,'#d8ccb0','left','stencil');wrap(plan.length?plan.join(', '):'nothing yet - tick buildings on the map',panelW-20,10,'normal').slice(0,2).forEach((l,k)=>T(l,px+10,253+k*13,10,plan.length?CREAM:'#8a8070','left','normal'));
  if(G.food<need)T('Not enough food for tomorrow!',px+10,285,10,'#e07050','left','normal');
  else T('Food lasts '+fd+' day'+(fd===1?'':'s'),px+10,285,10,'#a89a7e','left','normal');
  btn(px+8,VH-58,panelW-16,48,'Go to next night',pressGo,{line:C.amber,sz:16,sub:plan.length?'carry out the plan':'rest until dark',dis:!!G.ui});
  if(!G.ui&&!tk.length&&!G.repairH&&t.bs.some(b=>!b.searched)&&stateT<8){paper(mx+mw/2-160,VH-40,320,26);T('Tap buildings to tick them for searching',mx+mw/2,VH-26,11.5,INK.txt,'center','normal');}
  if(G.flash&&G.flash.t>0){paper(mx+mw/2-210,VH-46,420,32,'#e2c9b0');T(fitText(G.flash.s,400,12,'normal'),mx+mw/2,VH-29,12,INK.red,'center','normal');}
  if(G.ui)renderModal();
}
function itemRow(it,x,y,w){icon(it.ic,x+7,y,1,it.bad?INK.red:INK.txt);T(fitText(it.s,w-22,12,'normal'),x+20,y,12,it.bad?INK.red:INK.txt,'left','normal');}
function renderModal(){
  const u=G.ui;
  if(u.k==='confirm'){const m=modalCard(380,178);
    TS('DAYLIGHT LEFT',m.x+190,m.y+32,20,INK.txt,'center');
    T('You still have '+u.free+' hours free.',m.x+190,m.y+62,13,INK.txt,'center','normal');T('Spend them, or let night fall?',m.x+190,m.y+80,13,INK.dim,'center','normal');
    btn(m.x+20,m.y+110,150,44,'Keep planning',()=>{G.ui=null;},{sz:14,kind:'tag'});
    btn(m.x+186,m.y+108,176,48,'Let night fall',()=>{G.ui=null;runDay();},{sz:15,line:C.amber});return;}
  if(u.k==='work'){const m=modalCard(380,140),rep=u.phase==='repair';
    const b=rep?null:G.town.bs[u.q[Math.min(u.qi,u.q.length-1)]];
    TS(rep?'Repairing the barricade...':'Searching the '+BT[b.type].n.toLowerCase()+'...',m.x+190,m.y+38,17,INK.txt,'center');
    if(!rep&&u.q.length>1)T('Building '+(u.qi+1)+' of '+u.q.length,m.x+190,m.y+62,12,INK.dim,'center','normal');
    bar(m.x+40,m.y+82,300,8,u.t/u.dur,'#9a7a40');T(rep?G.repairH+' hours of hammering':b.hours+' hours pass',m.x+190,m.y+110,12,INK.dim,'center','normal');return;}
  if(u.k==='arrive'){const h=122+u.lines.length*22,m=modalCard(410,h);
    TS('ARRIVED',m.x+205,m.y+30,24,INK.txt,'center');T(G.town.n,m.x+205,m.y+56,15,INK.red,'center','marker');
    u.lines.forEach((s,i)=>T(fitText(s,380,12,'normal'),m.x+205,m.y+82+i*20,12,INK.dim,'center','normal'));
    btn(m.x+125,m.y+h-50,160,40,'Look around',()=>{G.ui=null;},{sz:15});return;}
  // end of day report
  const rows=[];u.res.forEach(r=>{rows.push({h:BT[G.town.bs[r.i].type].n});if(!r.items.length)rows.push({ic:'none',s:'Nothing useful.'});r.items.forEach(it=>rows.push(it));});
  if(u.rep){rows.push({h:'Barricade'});rows.push({ic:'hp',s:'+'+u.rep.hp+' HP for '+u.rep.h+' material'+(u.rep.h>1?'s':'')});}
  const cols=rows.length>11?2:1,per=Math.ceil(rows.length/cols),cw=cols>1?260:340,w=cw*cols+40,h=Math.min(VH-16,70+per*19+62),m=modalCard(w,h);
  TS('END OF THE DAY',m.x+w/2,m.y+26,19,INK.txt,'center');
  rows.forEach((r,k)=>{const x=m.x+20+Math.floor(k/per)*cw,y=m.y+56+(k%per)*19;if(r.h)T(r.h,x,y,13,INK.red,'left','marker');else if(r.ic==='none')T(r.s,x+20,y,12,INK.dim,'left','normal');else itemRow(r,x,y,cw-10);});
  btn(m.x+w/2-100,m.y+h-54,200,44,'Ready the night',()=>{G.ui=null;toPrep();},{sz:15,line:C.amber});
}
function updateDay(dt){
  if(G.flash&&G.flash.t>0)G.flash.t-=dt;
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
