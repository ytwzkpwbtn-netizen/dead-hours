/* ---------- workbench (armory) and fortify sheet (day screen) ---------- */
let BENCH={tab:0,sel:null};
function condOf(id){return G.cond[id]===undefined?100:G.cond[id];}
function freeFix(){return clsCount('mechanic')>0||hasR('smith');}
function overhaul(id){if(condOf(id)>=100)return;if(!freeFix()){if(G.mats<3){sfx('bad');return;}G.mats-=3;}G.cond[id]=100;sfx('reload');persist();}
function uniqueParts(slot){const out=[];for(const k of Object.keys(PARTS))if(PARTS[k].slot===slot&&G.parts.includes(k))out.push(k);return out;}
function cyclePart(id,slot){
  G.att[id]=G.att[id]||{};const cur=G.att[id][slot]||null,avail=uniqueParts(slot);
  const list=[null,...Object.keys(PARTS).filter(k=>PARTS[k].slot===slot&&(avail.includes(k)||k===cur))];
  const next=list[(list.indexOf(cur)+1)%list.length];
  if(cur){G.parts.push(cur);G.att[id][slot]=null;}
  if(next&&next!==cur){const ix=G.parts.indexOf(next);if(ix>=0){G.parts.splice(ix,1);G.att[id][slot]=next;}}
  sfx('tap');persist();
}
function roundOpts(id){const w=WEAPONS[id];if(w.inf||w.res||w.aoe)return[];const o=['std'];for(const k of['hp','ap','inc','slug'])if((k!=='slug'||w.pel>1)&&(G.rs[k]>=1||G.wround[id]===k))o.push(k);return o;}
function cycleRound(id){const o=roundOpts(id);if(o.length<2){sfx('bad');return;}const cur=G.wround[id]||'std';G.wround[id]=o[(o.indexOf(cur)+1)%o.length];sfx('tap');}
function canPay(c){return(c.mats||0)<=G.mats&&(c.food||0)<=G.food&&(c.ammo||0)<=G.ammo;}
function costText(c){return[c.mats&&c.mats+' mats',c.food&&c.food+' food',c.ammo&&c.ammo+' ammo'].filter(Boolean).join(', ');}
function craft(r){if(!canPay(r.cost)){sfx('bad');return;}G.mats-=r.cost.mats||0;G.food-=r.cost.food||0;G.ammo-=r.cost.ammo||0;r.run();syncThrown();sfx('find');persist();}
function benchWeapons(){return G.weapons.slice().sort((a,b)=>WEAPONS[a].tier-WEAPONS[b].tier);}
function renderBench(){
  const w=640,h=352,m=modalCard(w,h);const ids=benchWeapons();if(!BENCH.sel||!G.weapons.includes(BENCH.sel))BENCH.sel=ids[0]||'pistol';
  TS('WORKBENCH',m.x+20,m.y+24,19,INK.txt,'left');
  btn(m.x+250,m.y+8,92,28,'Guns',()=>{BENCH.tab=0;},{sz:12,kind:'tag',dis:BENCH.tab===0});btn(m.x+350,m.y+8,92,28,'Craft',()=>{BENCH.tab=1;},{sz:12,kind:'tag',dis:BENCH.tab===1});
  btn(m.x+w-104,m.y+8,90,28,'Close',()=>{PG.bench=false;},{sz:12,kind:'tag'});
  T('Materials '+G.mats+'   ·   Food '+G.food+'   ·   Ammo '+Math.floor(G.ammo),m.x+20,m.y+44,10.5,INK.dim,'left','normal');
  if(BENCH.tab===0){
    const rows=ids.length,rh=Math.min(30,(h-100)/Math.max(rows,1));
    ids.forEach((id,i)=>{const y=m.y+60+i*rh,sel=id===BENCH.sel;ctx.fillStyle=sel?'rgba(150,40,26,.16)':'rgba(60,40,20,.05)';ctx.fillRect(m.x+16,y,230,rh-3);ctx.strokeStyle=sel?INK.red:'rgba(60,40,20,.25)';ctx.lineWidth=sel?1.6:1;ctx.strokeRect(m.x+16,y,230,rh-3);
      T(fitText(wLabel(id),150,12,'marker'),m.x+24,y+rh/2-1,12,INK.txt,'left','marker');const c=condOf(id);if(!WEAPONS[id].inf||WEAPONS[id].melee&&!WEAPONS[id].auto){ctx.fillStyle='rgba(0,0,0,.2)';ctx.fillRect(m.x+184,y+rh/2-4,54,6);ctx.fillStyle=c<30?'#a8463a':c<65?'#b08a40':'#7a8a4a';ctx.fillRect(m.x+184,y+rh/2-4,54*c/100,6);}
      btns.push({x:m.x+16,y,w:230,h:rh-3,fn:()=>{BENCH.sel=id;sfx('tap');}});});
    const id=BENCH.sel,W0=WEAPONS[id],px=m.x+268;
    T(wLabel(id),px,m.y+66,16,INK.red,'left','marker');T(W0.auto?'automatic':W0.melee?'melee':'one tap per shot',px+320,m.y+66,10.5,INK.dim,'right','normal');
    const c=condOf(id);T('Condition',px,m.y+92,10.5,INK.dim,'left','normal');ctx.fillStyle='rgba(0,0,0,.2)';ctx.fillRect(px+62,m.y+87,120,9);ctx.fillStyle=c<30?'#a8463a':c<65?'#b08a40':'#7a8a4a';ctx.fillRect(px+62,m.y+87,120*c/100,9);T(Math.round(c)+'%',px+190,m.y+92,10.5,INK.txt,'left','normal');
    btn(px+232,m.y+78,100,26,c>=100?'Sound':freeFix()?'Overhaul (free)':'Overhaul (3)',()=>overhaul(id),{sz:11,kind:'tag',dis:c>=100||(!freeFix()&&G.mats<3)});
    if(G.pfx[id])T('Prefix: '+PFX[G.pfx[id]].n+' - '+({rusty:'less damage, wears faster',tuned:'fires 15% faster',heavy:'+20% damage, slower',lucky:'10% chance of double damage'})[G.pfx[id]],px,m.y+118,10.5,INK.dim,'left','normal');
    T('PARTS (tap a slot to change)',px,m.y+142,10.5,INK.red,'left','marker');
    SLOTS.forEach((s,k)=>{const x=px+(k%2)*168,y=m.y+152+Math.floor(k/2)*42,cur=(G.att[id]||{})[s],have=uniqueParts(s).length;
      plate(x,y,160,36);T(s.toUpperCase(),x+10,y+9,8,'#9a958a','left','normal');T(cur?PARTS[cur].n:(have?'empty (tap)':'empty'),x+10,y+25,11.5,cur?'#ece4d0':'#8a8478','left','stencil');if(cur)T(fitText(PARTS[cur].d,70,8.5,'normal'),x+154,y+25,8.5,'#a8a090','right','normal');
      btns.push({x,y,w:160,h:36,fn:()=>{if(cur||have)cyclePart(id,s);else sfx('bad');}});});
    const ro=roundOpts(id);if(ro.length>1){const cur=G.wround[id]||'std';T('ROUNDS',px,m.y+246,10.5,INK.red,'left','marker');btn(px+64,m.y+232,168,28,ROUNDS[cur].n+' ('+(cur==='std'?'plain':Math.floor(G.rs[cur])+' left')+')',()=>cycleRound(id),{sz:11,kind:'tag'});}
    else if(!W0.inf&&!W0.res&&!W0.aoe)T('No special rounds in stock.',px,m.y+246,10.5,INK.dim,'left','normal');
    T(fitText('Spare parts: '+(G.parts.length?G.parts.map(p=>PARTS[p].n).join(', '):'none'),w-40,10,'normal'),m.x+20,m.y+h-18,10,INK.dim,'left','normal');
  }else{
    RECIPES.forEach((r,i)=>{const y=m.y+62+i*50,ok=canPay(r.cost);T(r.n,m.x+24,y+12,14,INK.txt,'left','marker');T(costText(r.cost)+'  ->  '+r.out,m.x+24,y+30,10.5,ok?INK.dim:INK.red,'left','normal');
      btn(m.x+w-140,y+2,110,36,'Make',()=>craft(r),{sz:13,dis:!ok,kind:'plank'});});
    T('Stock: '+Object.keys(XNAME).map(k=>XNAME[k].toLowerCase()+' '+Math.floor(G.xs[k])).join(', ')+'   ·   wire traps '+G.traps.wire,m.x+20,m.y+h-18,10,INK.dim,'left','normal');
  }
}

/* ---------- fortify sheet ---------- */
function fortState(k){return G.forts.includes(k)?'built':G.fortPlan.includes(k)?'planned':'';}
function plannedMats(){return(G.repairH||0)+G.fortPlan.reduce((a,k)=>a+FORTS[k].m,0);}
function toggleFort(k){
  const st=fortState(k);if(st==='built')return;
  if(st==='planned'){G.fortPlan.splice(G.fortPlan.indexOf(k),1);sfx('tap');return;}
  const F=FORTS[k];
  if(G.forts.length+G.fortPlan.length>=MAX_FORTS){flash('A shelter can hold only '+MAX_FORTS+' fortifications.');return;}
  if(F.needs&&!G.kits[F.needs]){flash('The '+F.n.toLowerCase()+' needs a '+KITS[F.needs].n.toLowerCase()+'.');return;}
  if(F.h>freeHours()){flash('Not enough hours: '+F.n.toLowerCase()+' takes '+F.h+'.');return;}
  if(plannedMats()+F.m>G.mats){flash('Not enough materials: '+F.n.toLowerCase()+' costs '+F.m+'.');return;}
  G.fortPlan.push(k);sfx('bar');
}
function applyForts(){const done=[];for(const k of G.fortPlan){const F=FORTS[k];if(G.mats<F.m)continue;G.mats-=F.m;G.forts.push(k);if(k==='reinforce'){G.town.barMax+=25;G.bar+=25;}done.push(F.n);addLog('Built: '+F.n+'.');}G.fortPlan=[];return done;}
function setDeploy(k){G.deploy=G.deploy===k?null:k;sfx('tap');}
function renderFort(){
  const w=520,rows=Object.keys(FORTS),h=96+rows.length*34+86,m=modalCard(w,Math.min(h,VH-6));
  TS('FORTIFY THE SHELTER',m.x+w/2,m.y+24,18,INK.txt,'center');T('Up to '+MAX_FORTS+' per shelter. Built when you press Go to next night.',m.x+w/2,m.y+42,10.5,INK.dim,'center','normal');
  rows.forEach((k,i)=>{const F=FORTS[k],y=m.y+54+i*34,st=fortState(k),dis=st!=='built'&&st!=='planned'&&!!(F.needs&&!G.kits[F.needs]);
    ctx.fillStyle=st==='built'?'rgba(90,120,60,.2)':st==='planned'?'rgba(150,40,26,.14)':'rgba(60,40,20,.05)';ctx.fillRect(m.x+16,y,w-32,31);ctx.strokeStyle='rgba(60,40,20,.3)';ctx.strokeRect(m.x+16,y,w-32,31);
    T(F.n,m.x+24,y+11,12.5,dis?INK.dim:INK.txt,'left','marker');T(fitText(F.d,w-190,9.5,'normal'),m.x+24,y+24,9.5,INK.dim,'left','normal');
    T(st==='built'?'built':st==='planned'?'planned - tap to cancel':F.m+' mats, '+F.h+'h',m.x+w-24,y+16,10.5,st==='built'?'#4a6a30':st==='planned'?INK.red:INK.txt,'right','normal');
    btns.push({x:m.x+16,y,w:w-32,h:31,fn:()=>toggleFort(k)});});
  const ky=m.y+60+rows.length*34;T('KITS',m.x+20,ky+6,10.5,INK.red,'left','marker');
  const owned=Object.keys(KITS).filter(k=>G.kits[k]>0);
  if(!owned.length)T('None yet. Depots, checkpoints and hardware stores sometimes hold them.',m.x+70,ky+6,10.5,INK.dim,'left','normal');
  owned.forEach((k,i)=>{const x=m.x+70+i*108;if(k==='prefab')T('Prefab x'+G.kits.prefab+' (used on arrival)',x,ky+6,10,INK.dim,'left','normal');
    else if(k==='gen')T('Generator ready',x,ky+6,10,INK.dim,'left','normal');
    else btn(x,ky-8,100,28,KITS[k].n+(G.deploy===k?' ON':''),()=>setDeploy(k),{sz:10,kind:'tag'});});
  btn(m.x+w/2-60,m.y+Math.min(h,VH-6)-46,120,36,'Done',()=>{G.ui=null;},{sz:14,line:C.amber});
}
