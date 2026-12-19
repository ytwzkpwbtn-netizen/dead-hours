/* ---------- night phase: the dead cross the room toward the barricade ---------- */
const YOU={sk:0,jk:0,pn:0,pack:true,cap:'#3b4232',hair:'#2b2118'};
const DEF_P=[54,262],CREW_POS=[[40,168],[92,214],[44,332],[96,374]];
function defPos(i){const p=i<0?DEF_P:CREW_POS[i%4];return{x:bxAt(p[1])+p[0],y:p[1]};}

function zombiePool(d,nights){
  const p=[['normal',100]];
  if(d>=1||nights>=2)p.push(['runner',d>=1?26+d*4:8]);
  if(d>=1)p.push(['dog',9+d*2],['crawler',6+d*3]);
  if(d>=1.5)p.push(['screamer',2+d*1.5],['spitter',3+d*2]);
  if(d>=2)p.push(['fat',7+d*2],['riot',3+d*2]);
  if(d>=2.2)p.push(['bloater',2+d*2]);
  if(d>=2.7)p.push(['armored',9+d*2]);
  return p;
}
function pickZ(pool){let t=0;for(const e of pool)t+=e[1];let r=Math.random()*t;for(const e of pool){r-=e[1];if(r<=0)return e[0];}return'normal';}
function applyAffix(z,a){z.aff=a;z.elite=true;if(a==='armoured'){z.hp*=3;z.max=z.hp;}if(a==='swift')z.sp*=1.6;if(a==='alpha')N.alphas++;}
function spawnZ(force,opt){
  opt=opt||{};const d=G.town.diff,t=force||pickZ(zombiePool(d,G.town.nights)),D=ZT[t],y=opt.y!==undefined?opt.y:rnd(LANE_T,LANE_B);
  const run=!force&&t==='normal'&&Math.random()<.09+d*.01,hp=opt.hp||D.hp*(1+.2*d)*(run?.85:1);
  const weap=!force&&(t==='normal'||t==='runner')&&d>=2&&Math.random()<.07+.05*(d-2)?pick(['sledge','machete']):null;
  const z=Object.assign(zLook(t),{t,x:opt.x!==undefined?opt.x:-30-rnd(0,40),y,s:SY(y),hp,max:hp,sp:D.sp*(1+d*.08)*rnd(.86,1.14)*(run?2.5:1),run,weap,
    ph:Math.random()*6,hit:0,stuck:0,stag:0,atkT:rnd(.1,D.atk),off:rnd(0,20),dead:false,dying:0,atk:false,burn:0,big:opt.big||1,boss:opt.boss||null,aff:null,elite:false,adm:opt.adm||0,ati:opt.ati||0,callT:opt.boss==='choir'?8:0,spT:rnd(2,6),noHeal:0});
  if(!force&&!opt.extra&&d>=2&&Math.random()<1/14&&t!=='dog'&&t!=='crawler')applyAffix(z,pick(Object.keys(AFFIX)));
  N.zs.push(z);if(opt.extra){N.total++;N.spawned++;}else if(!opt.boss)N.spawned++;return z;
}
const NIGHT_K=[17,11,1.8],BASE_D=[1,1,2,2,3,3];
function nightTotal(t){let total=(NIGHT_K[0]+NIGHT_K[1]*t.diff+NIGHT_K[2]*t.diff*t.diff+2*t.nights)*(.85+.3*t.pop);
  total*=1+.15*((t.dang||1)-BASE_D[t.stage]);if(t.tags&&t.tags.includes('quarantine'))total*=1.3;if(t.tags&&t.tags.includes('haven'))total*=.5;
  if(G.noise)total*=1+.1*G.noise;if(G&&G.relics&&G.relics.includes('bell'))total*=1.2;if(t.final)total*=1.08;return Math.round(total);}
const AMMO_AUTO=.34,CREW_AMMO=.5;
function wi(id){if(!N.wi[id])N.wi[id]=wInst(id);return N.wi[id];}
function wInst(id){
  const w=WEAPONS[id],a=(G.att&&G.att[id])||{},px=G.pfx&&G.pfx[id],o=Object.assign({},w);o.hsm=w.hsm||2.2;o.sil=!!w.sil;o.wear=1;o.luck=0;
  if(a.muzzle==='suppressor'){o.sil=true;o.dmg*=.95;}if(a.muzzle==='comp')o.spr*=.6;
  if(a.optic==='reddot')o.spr*=.8;if(a.optic==='scope'){o.rng*=1.3;o.hsm*=1.15;}
  if(a.mag==='extmag')o.mag=Math.round(o.mag*1.5);if(a.mag==='drum'){o.mag*=2;o.rel*=1.2;}
  if(a.grip==='foregrip')o.rel*=.8;if(a.grip==='stock')o.spr*=.8;
  if(px==='rusty'){o.dmg*=.85;o.wear=1.5;}if(px==='tuned')o.rate*=1.15;if(px==='heavy'){o.dmg*=1.2;o.rate*=.9;}if(px==='lucky')o.luck=.1;
  return o;
}
function costOf(id){const w=WEAPONS[id];if(w.inf)return 0;if(w.res)return w.rc||1;return w.ac!==undefined?w.ac:w.auto?AMMO_AUTO:1;}
function ammoCost(id){return costOf(id);}
function stockOf(k){return k==='ammo'?N.ammo:k==='mats'?N.mats:N.xs[k];}
function payRes(id,mult){const w=WEAPONS[id];if(w.inf)return true;const k=w.res||'ammo',c=costOf(id)*(mult||1);if(stockOf(k)<c-1e-9)return false;
  if(k==='ammo')N.ammo-=c;else if(k==='mats')N.mats-=c;else N.xs[k]-=c;return true;}
function canAfford(id,mult){const w=WEAPONS[id];if(w.inf)return true;return stockOf(w.res||'ammo')>=costOf(id)*(mult||1)-1e-9;}
function roundFor(id){const w=WEAPONS[id];if(w.inf||w.res||w.aoe)return'std';const r=G.wround[id]||'std';if(r==='std')return'std';if(r==='slug'&&w.pel<2)return'std';return N.rs[r]>=1?r:'std';}
function payRound(id,rk,mult){if(rk==='std')return;const c=Math.max(.34,costOf(id)*(mult||1));N.rs[rk]=Math.max(0,N.rs[rk]-c);}
function nearBarrier(px){let n=0;for(const z of N.zs)if(!z.dead&&z.x>bxAt(z.y)-px)n++;return n;}
function atkCount(){let n=0;for(const z of N.zs)if(!z.dead&&z.atk)n++;return n;}
function startNight(){
  syncThrown();validateLoad();const t=G.town,d=t.diff;G.newW=[];
  sceneFor(t.inside);resetDecals();
  const total=nightTotal(t),dur=44+d*2,sched=[];for(let i=0;i<total;i++)sched.push(rnd(1.5,dur));
  const swarm=dur*.62;for(let i=0;i<Math.floor(total*.14);i++)sched[i]=swarm+rnd(-1.2,1.2);
  sched.sort((a,b)=>a-b);
  const slots=G.load.you.filter(Boolean);if(!slots.some(id=>WEAPONS[id].inf))slots.push('pistol');
  const pp=defPos(-1),forts=G.forts||[],gen=G.kits.gen>0&&G.mats>=1&&(forts.includes('flood')||G.deploy==='fence');
  if(gen)G.mats-=1;
  N={t:0,dur,banner:2.8,total,spawned:0,kills:0,heads:0,zs:[],fx:[],bar:G.bar,barMax:t.barMax,shake:0,sched,paused:false,over:0,swarmAt:swarm,warn:0,mlight:0,mx:0,my:0,
    aimP:null,tapBuf:0,slot:0,ammo:G.ammo,ammo0:G.ammo,mats:G.mats,noAmmo:0,saves:0,wi:{},cond:Object.assign({},G.cond),loud:0,
    xs:Object.assign({},G.xs),rs:Object.assign({},G.rs),fires:[],flare:0,alphas:0,drops:[],boon:0,rosary:hasR('rosary'),second:forts.includes('second')?25:0,
    forts,flood:gen&&forts.includes('flood'),fence:gen&&G.deploy==='fence',turret:G.deploy==='turret'?{cd:0}:null,tower:forts.includes('tower'),gate:forts.includes('gate'),
    boss:t.boss||null,bossDone:false,
    P:{x:pp.x,y:pp.y,s:SY(pp.y),u:Object.assign({hurt:0},YOU),slots,mags:{},cd:0,rl:0,sw:0,ang:Math.PI,kick:0,jam:{},clr:0},
    crew:G.crew.map((c,i)=>{let id=G.load.crew[i]||'pistol';if(c.cls==='brawler'&&!WEAPONS[id].melee)id='club';const p=defPos(i),ups=c.ups||[];
      return{i,c:Object.assign({hurt:0},c),id,cur:id,x:p.x,y:p.y,s:SY(p.y),mag:1,cd:rnd(.3,1.2),rl:0,ang:Math.PI,alive:true,fled:false,kick:0,pk:c.perks||[],cls:c.cls,wn:false,saved:false,jam:0,
        uses:0,max:ups.includes('twice')?2:1,want:0,dmgm:(c.cls==='soldier'?1.1:1)*(ups.includes('dmg')?1.1:1),tower:false};}),
    traps:G.placed.map(p=>({k:p.k,x:p.x,y:p.y,used:false,src:p,hits:0}))};
  N.crew.forEach(c=>{c.mag=wi(c.id).mag;});
  if(N.tower){const best=N.crew.find(c=>c.cls==='marksman')||N.crew[0];if(best)best.tower=true;}
  slots.forEach(id=>N.P.mags[id]=wi(id).mag);
  if(t.boss)N.bossAt={butcher:16,choir:12,harbor:0}[t.boss];
  setState('night');sfx('night');
}
function syncThrown(){for(const k of['molotov','pipe']){const id=k==='pipe'?'pipebomb':k;if(G.xs[k]>0&&!G.weapons.includes(id))G.weapons.push(id);}}
function curId(){return N.P.slots[N.slot]||N.P.slots[0];}
function shoulder(u){return{x:u.x-1.8*u.s,y:u.y-62*u.s};}
function startReload(){const P=N.P,id=curId(),w=wi(id);if(P.rl>0||P.mags[id]>=w.mag||P.jam[id])return;P.rl=w.rel;P.rlId=id;sfx('reload');}
function selectSlot(i){const P=N.P;if(!P.slots[i])return;
  if(i===N.slot){const id=P.slots[i];if(P.jam[id]&&P.clr<=0){P.clr=.9;sfx('reload');}return;}
  if(!canAfford(P.slots[i])){N.noAmmo=1.2;sfx('bad');return;}N.slot=i;P.sw=.35;P.rl=0;N.tapBuf=0;sfx('tap');}

/* ---------- ray / damage ---------- */
function rayCircle(ox,oy,dx,dy,cx,cy,r,range){const t=(cx-ox)*dx+(cy-oy)*dy;if(t<0||t>range)return null;const px=ox+dx*t-cx,py=oy+dy*t-cy,d2=px*px+py*py;if(d2>r*r)return null;return t-Math.sqrt(r*r-d2);}
function rayZombie(ox,oy,dx,dy,range,z){
  const P=zParts(z),th=rayCircle(ox,oy,dx,dy,P.h[0],P.h[1],P.h[2],range);
  if(th!==null)return{t:th,head:true};
  let best=null;
  for(const c of P.caps)for(let i=0;i<=5;i++){const f=i/5,t=rayCircle(ox,oy,dx,dy,c[0]+(c[2]-c[0])*f,c[1]+(c[3]-c[1])*f,c[4],range);if(t!==null&&(best===null||t<best))best=t;}
  return best===null?null:{t:best,head:false};
}
function part(x,y,vx,vy,gy,col,sz,stp,life){N.fx.push({k:'p',x,y,vx,vy,gy,col,sz:sz||2.2,st:stp,life:life||1.2});}
function fxText(x,y,s){N.fx.push({k:'txt',x,y,s,life:1.6,max:1.6});}
function killZ(z,head,hx,hy){
  z.dead=true;z.dying=.001;N.kills++;if(head)N.heads++;sfx('kill');if(z.aff==='alpha')N.alphas=Math.max(0,N.alphas-1);
  for(let i=0;i<12;i++)part(hx,hy,rnd(-110,60),rnd(-170,-20),z.y+rnd(-5,6),'#6e1712',rnd(2,3.4),true);
  if(z.t==='bloater'||z.aff==='explosive'){explode(z.x,z.y-24*z.s,z.t==='bloater'?72:64,z.t==='bloater'?120:90,{fromZ:z});if(z.x>bxAt(z.y)-70){N.bar-=z.t==='bloater'?11:7;fxText(z.x,z.y-70,'BURST');}}
  if(z.elite&&!z.boss){const a=ri(5,12);N.ammo+=a;N.drops.push({ic:'ammo',s:'Elite '+AFFIX[z.aff].n.toLowerCase()+': +'+a+' ammo'});if(Math.random()<.35){const p=pick(Object.keys(PARTS));G.parts.push(p);N.drops.push({ic:'wp',s:'Elite drop: '+PARTS[p].n});}if(Math.random()<.1){N.boon++;N.drops.push({ic:'relic',s:'Elite drop: a relic'});}}
  if(z.boss){fxText(z.x,z.y-90,BOSS_OF[z.boss]?BOSS_OF[z.boss].n+' falls':'It falls');N.shake=10;if(z.boss==='butcher'||z.boss==='choir'){N.bossDone=true;N.boon++;N.drops.push({ic:'relic',s:BOSS_OF[z.boss].n+' is dead: a relic'});const a=ri(25,40);N.ammo+=a;N.drops.push({ic:'ammo',s:'+'+a+' ammo from the lair'});}
    if(z.boss==='choir'){for(const q of N.zs)if(q.callT!==undefined&&q.boss!=='choir'){}}}
}
function hurtZ(z,d,head,hx,hy,dx,dy,o){
  if(z.dead)return;o=o||{};const D=ZT[z.t];let arm=D.armor||1;if(z.aff==='armoured')arm=Math.min(arm,.4);
  let dm=d;if(z.t==='riot'&&!head&&!o.fire)dm*=.12;
  if(o.rk==='ap'){arm=1;if(D.armor||z.aff==='armoured'||z.big>1||z.t==='riot')dm*=1.5;}
  if(o.rk==='hp')dm*=(D.armor||z.aff==='armoured'||z.big>1||z.t==='riot')?.7:1.25;
  if(head){let hm=o.hsm||2.2;if(D.armor&&o.rk!=='ap')hm=Math.min(hm,1.3);hm*=1+(hasR('hunter')?.25:0)+(N.flare>0?(hasR('lamp')?.5:.25):0)+(N.flood?(hasR('lamp')?.3:.15):0);dm*=hm;}else dm*=arm;
  if(o.lucky&&Math.random()<o.lucky)dm*=2;
  if(o.rk==='inc'||o.burn)z.burn=Math.max(z.burn,o.burnT||4);
  z.hp-=dm;z.hit=.06;z.noHeal=3;sfx(head?'head':'hit');
  if(!z.atk&&!z.big){z.x-=Math.min(7,dm*.07)*z.s;z.stag=.16;}
  for(let i=0;i<(head?8:4);i++)part(hx,hy,dx*rnd(30,140)+rnd(-50,50),rnd(-150,-10),z.y+rnd(-4,5),i%3?'#6e1712':'#8e2218',rnd(1.6,2.8),true);
  if(head)N.fx.push({k:'txt',x:z.x,y:hy-16,s:'HEADSHOT',life:.75,max:.75});
  if(z.hp<=0)killZ(z,head,hx,hy);
}
function explode(x,y,r,dmg,o){
  o=o||{};sfx('boom');N.shake=Math.max(N.shake,9);N.fx.push({k:'boom',x,y,r,life:.5,max:.5});N.mlight=.25;N.mx=x;N.my=y;
  stamp(()=>floorBlob(x,y+16,r*.9,'rgba(8,6,4,.55)'));
  for(let i=0;i<14;i++)part(x,y,rnd(-200,200),rnd(-260,-40),y+rnd(5,30),pick(['#3a3430','#5a4a3a','#2a2624']),rnd(1.5,3),true);
  for(const z of N.zs){if(z.dead||z===o.fromZ)continue;const dd=Math.hypot(z.x-x,(z.y-30*z.s)-y);if(dd<r){hurtZ(z,dmg*(1-dd/r*.6),false,z.x,z.y-30*z.s,0,-1,{fire:1,burn:o.burn,burnT:5});}}
  if(!o.noChain)for(const t of N.traps){if(t.used)continue;const dd=Math.hypot(t.x-x,t.y-13-y);if(dd<r*.9&&dd>3&&(t.k==='gas'||(hasR('powder')&&t.k==='mine'))){t.used=true;t.chain=.15;}}
}
function tdm(){return(hasR('powder')?1.5:1)*(clsCount('trapper')?1.5:1)*(N.gate?2:1);}
function wearGun(src,id){
  if(src.noWear)return false;const w=wi(id);if(w.inf&&!w.melee)return false;const a=w.auto?.045:w.melee?.5:.35;
  N.cond[id]=Math.max(0,(N.cond[id]===undefined?100:N.cond[id])-a*w.wear);
  if(!hasR('smith')&&N.cond[id]<30&&!w.melee){const pj=(30-N.cond[id])/100*(w.auto?.4:1);if(Math.random()<pj)return true;}
  return false;
}
function shoot(src,id,ang,opt){
  const w=wi(id),sh=shoulder(src),dx0=Math.cos(ang),dy0=Math.sin(ang),len=muzzleOff(id)*src.s;
  const mx=sh.x+dx0*len,my=sh.y+dy0*len,rk=opt.round||'std',rng=w.rng*(opt.rngMul||1);src.kick=1;
  if(!w.sil)N.loud+=opt.crew?(opt.loud?2:1):1;
  const burn=w.burn||(rk==='inc'?4:0);
  if(w.aoe){
    let hx,hy;
    if(w.kind==='throw'){hy=clamp(opt.ty,LANE_T,LANE_B);hx=clamp(opt.tx,50,bxAt(hy)-24);}
    else{let best=rng;hx=mx+dx0*rng;hy=my+dy0*rng;for(const z of N.zs){if(z.dead)continue;const r=rayZombie(mx,my,dx0,dy0,rng,z);if(r&&r.t<best){best=r.t;hx=mx+dx0*r.t;hy=my+dy0*r.t;}}}
    N.fx.push({k:'tr',x1:mx,y1:my,x2:hx,y2:hy,life:.12,max:.12,col:'255,170,80'});
    if(w.aoe.patch)N.fires.push({x:hx,y:hy+20,r:w.aoe.r,t:w.aoe.patch,k:0});
    explode(hx,hy,w.aoe.r,w.aoe.d,{burn:w.aoe.burn});return;}
  const pel=rk==='slug'?1:w.pel;
  for(let p=0;p<pel;p++){
    const a=ang+rnd(-w.spr,w.spr)*(opt.spr||1)*(rk==='slug'?.25:1)*(N.flood?.9:1),dx=Math.cos(a),dy=Math.sin(a),hits=[];
    for(const z of N.zs){if(z.dead)continue;const r=rayZombie(mx,my,dx,dy,rng,z);if(r)hits.push({z,t:r.t,head:r.head});}
    hits.sort((a,b)=>a.t-b.t);let end=rng,dm=w.dmg*(rk==='slug'?w.pel*.9:1)*(opt.dmg||1);
    for(let k=0;k<Math.min(w.pierce,hits.length);k++){const h=hits[k];hurtZ(h.z,dm,h.head,mx+dx*h.t,my+dy*h.t,dx,dy,{hsm:w.hsm,rk,lucky:w.luck,burn:burn,burnT:w.burn?5:4});end=h.t;dm*=.62;if(w.stag&&h.z.big<=1.2){h.z.stag=.6;}}
    for(const t of N.traps){if(t.used||t.k!=='gas')continue;const ts=SY(t.y),cy=t.y-13*ts,r=rayCircle(mx,my,dx,dy,t.x,cy,10*ts,end);if(r!==null){t.used=true;explode(t.x,cy,88,260*tdm());}}
    if(!w.melee||p===0)N.fx.push({k:'tr',x1:mx,y1:my,x2:mx+dx*end,y2:my+dy*end,life:w.flame?.09:.055,max:w.flame?.09:.055,col:w.flame||burn?'255,150,60':'255,226,160'});
  }
  if(w.flare){N.flare=Math.max(N.flare,hasR('lamp')?14:7);fxText(mx,my-40,'FLARE');}
  N.fx.push({k:'fl',x:mx,y:my,life:.06,max:.06,r:(w.kind==='mini'?10:7)*src.s});
  N.mlight=Math.max(N.mlight,w.kind==='saw'||w.melee?0:.07);N.mx=mx;N.my=my;sfx(w.snd);
  if(w.snd==='shotgun'||w.snd==='revolver'||w.snd==='rifle')N.shake=Math.max(N.shake,2.2);
  if(w.kind!=='saw'&&!w.melee&&w.kind!=='bow'&&w.kind!=='xbow'&&!w.flame)part(sh.x+6*src.s,sh.y+3,rnd(10,60),rnd(-110,-50),src.y+rnd(-4,6),'#b0903e',2.2,true,2);
}

/* ---------- survivor abilities ---------- */
const AUTO_WHEN={
  soldier:()=>nearBarrier(150)>=6,
  medic:()=>N.crew.some(c=>!c.alive||c.wn),
  mechanic:()=>N.bar<N.barMax*.5,
  scout:()=>N.zs.length>=9||N.zs.some(z=>z.boss),
  brawler:()=>atkCount()>=3,
  marksman:()=>N.zs.some(z=>!z.dead&&!z.boss&&(z.elite||z.hp>=100)),
  trapper:()=>N.traps.some(t=>!t.used&&(t.k==='mine'||t.k==='gas')&&N.zs.some(z=>!z.dead&&Math.abs(z.x-t.x)<70&&Math.abs(z.y-t.y)<40)),
};
function useAbility(c){
  if(!c.alive||c.uses>=c.max||!AUTO_WHEN[c.cls]||moraleState()<2)return false;
  let ok=false;const tx=c.x-60,ty=c.y-80*c.s;
  switch(c.cls){
    case'soldier':{let n=0;for(const z of N.zs)if(!z.dead&&n<6&&z.x>-20){z.stuck=Math.max(z.stuck,z.boss?1.5:4);n++;}ok=n>0;if(ok)fxText(tx,ty,'SUPPRESS');break;}
    case'medic':{const dead=N.crew.find(x=>!x.alive);if(dead){dead.alive=true;dead.wn=true;dead.c.wound=2;fxText(dead.x,dead.y-80*dead.s,dead.c.n+' is back up');ok=true;}else{const w=N.crew.find(x=>x.wn);if(w){w.wn=false;fxText(w.x,w.y-80*w.s,'patched up');ok=true;}}break;}
    case'mechanic':N.bar=Math.min(N.barMax,N.bar+15);fxText(tx,ty,'JURY-RIG +15');ok=true;break;
    case'scout':N.flare=Math.max(N.flare,hasR('lamp')?16:8);fxText(tx,ty,'FLARE');ok=true;break;
    case'brawler':{let n=0;for(const z of N.zs)if(!z.dead&&z.atk&&!z.boss){z.x-=46*z.s;z.stag=.8;z.atk=false;n++;}ok=n>0;if(ok){fxText(tx,ty,'SHOVE');N.shake=4;}break;}
    case'marksman':{let t=null;for(const z of N.zs)if(!z.dead&&!z.boss&&(!t||z.hp>t.hp))t=z;if(t){const hp=zParts(t).h;hurtZ(t,99999,true,hp[0],hp[1],1,0,{});fxText(tx,ty,'CALLED SHOT');ok=true;}break;}
    case'trapper':{let n=0;for(const t of N.traps)if(!t.used&&(t.k==='mine'||t.k==='gas')){t.used=true;t.chain=.1+.12*n;n++;}ok=n>0;if(ok)fxText(tx,ty,'DETONATE');break;}
  }
  if(ok){c.uses++;c.want=0;sfx('tap');}return ok;
}

/* ---------- update ---------- */
function updateNight(dt){
  if(N.paused)return;
  if(N.banner>0){N.banner-=dt;return;}
  N.t+=dt;N.tapBuf=Math.max(0,N.tapBuf-dt);N.noAmmo=Math.max(0,N.noAmmo-dt);N.warn=Math.max(0,N.warn-dt);N.mlight=Math.max(0,N.mlight-dt);N.flare=Math.max(0,N.flare-dt);
  while(N.sched.length&&N.sched[0]<=N.t){N.sched.shift();spawnZ();}
  if(!N.warned&&N.t>N.swarmAt-3){N.warned=true;N.warn=2.4;sfx('groan');setTimeout(()=>sfx('groan'),300);}
  if(Math.random()<dt*.5*Math.min(1,N.zs.length/6))sfx('groan');
  bossLogic(dt);
  // player
  const P=N.P,id=curId(),w=wi(id);P.cd-=dt;P.sw-=dt;P.u.hurt-=dt;P.kick=Math.max(0,P.kick-dt*9);
  if(P.clr>0){P.clr-=dt;if(P.clr<=0)P.jam[id]=false;}
  if(P.rl>0){P.rl-=dt;if(P.rl<=0)P.mags[P.rlId]=wi(P.rlId).mag;}
  const aim=BOT&&BOT.ax!==undefined?{x:BOT.ax,y:BOT.ay,on:BOT.fire,tap:BOT.tap}:(N.aimP?{x:N.aimP.x,y:N.aimP.y,on:true}:null);
  if(aim){const sh=shoulder(P);P.ang=Math.atan2(aim.y-sh.y,Math.min(aim.x,sh.x-24)-sh.x);}
  if(P.jam[id]&&BOT&&P.clr<=0)P.clr=.9;
  if(aim&&aim.on&&P.cd<=0&&P.rl<=0&&P.sw<=0&&!P.jam[id]&&(w.auto||N.tapBuf>0||aim.tap)){
    if(P.mags[id]>0){const rk=roundFor(id);
      if(payRes(id)){const jam=wearGun(P,id);payRound(id,rk);shoot(P,id,P.ang,{round:rk,tx:aim.x,ty:aim.y});P.mags[id]--;P.cd=1/w.rate;N.tapBuf=0;if(jam){P.jam[id]=true;fxText(P.x,P.y-90*P.s,'JAMMED');sfx('bad');}else if(P.mags[id]<=0)startReload();}
      else{N.noAmmo=1.6;P.cd=.4;N.tapBuf=0;sfx('reload');const sa=P.slots.findIndex(s=>WEAPONS[s].inf);if(sa>=0&&sa!==N.slot)selectSlot(sa);}}
    else startReload();
  }
  if(P.mags[id]<=0&&P.rl<=0&&!P.jam[id])startReload();
  // crew
  const shaken=moraleState()<2;
  for(const c of N.crew){
    if(!c.alive)continue;c.c.hurt-=dt;c.kick=Math.max(0,c.kick-dt*9);c.fled=N.bar<6;
    if(!c.fled&&!shaken&&AUTO_WHEN[c.cls]&&c.uses<c.max){if(AUTO_WHEN[c.cls]())c.want+=dt;else c.want=Math.max(0,c.want-dt);if(c.want>=2.5)useAbility(c);}
    if(c.fled)continue;
    const thr=c.pk.includes('thrifty')?.5:1,cw0=WEAPONS[c.id],cm=c.cls==='brawler'?0:1,want=(cm&&!canAfford(c.id,CREW_AMMO*thr))?'pistol':c.id;
    if(want!==c.cur){c.cur=want;c.mag=wi(want).mag;c.rl=0;}
    const cw=wi(c.cur),quick=c.pk.includes('quick')||c.cls==='marksman',ace=c.cls==='marksman',woundM=(c.wn||c.c.wound)?2:1;c.cd-=dt;
    if(c.jam>0){c.jam-=dt;continue;}
    if(c.rl>0){c.rl-=dt;if(c.rl<=0)c.mag=cw.mag;continue;}
    if(c.cd>0)continue;
    const rm=cw.melee?1.35:c.tower?1.4:1;let tg=null,ts=-1e9;for(const z of N.zs){if(z.dead||z.x<20)continue;if(c.x-z.x<cw.rng*rm){const s=z.x+((z.t==='screamer'||z.t==='spitter')?220:0)+(z.boss?300:0);if(s>ts){ts=s;tg=z;}}}
    if(tg&&(cm?payRes(c.cur,CREW_AMMO*thr):true)){const sh=shoulder(c),hp=zParts(tg).h,rk=cm?roundFor(c.cur):'std';c.ang=Math.atan2(hp[1]+12*tg.s-sh.y,hp[0]-sh.x);
      if(cm)payRound(c.cur,rk,CREW_AMMO*thr);const jam=cm?wearGun(c,c.cur):false;
      shoot(c,c.cur,c.ang,{crew:1,loud:c.pk.includes('loud'),spr:(ace?.9:1.9)*(c.pk.includes('nervous')&&N.zs.length>8?1.6:1),dmg:(ace?1.15:.9)*c.dmgm,round:rk,rngMul:rm,tx:tg.x,ty:tg.y});c.mag--;
      if(jam){c.jam=1.6;}
      c.cd=(1/(cw.rate*.32)+rnd(.2,.7))*(quick?.8:1)*woundM;if(c.mag<=0)c.rl=cw.rel*1.6*(quick?.5:1);}
  }
  // fire patches and burning
  for(const f of N.fires){f.t-=dt;f.k-=dt;if(f.k<=0){f.k=.4;for(const z of N.zs)if(!z.dead&&Math.hypot(z.x-f.x,(z.y-f.y)*2.2)<f.r){z.burn=Math.max(z.burn,3);hurtZ(z,9,false,z.x,z.y-30*z.s,0,-1,{fire:1,burn:1});}}}
  N.fires=N.fires.filter(f=>f.t>0);
  // turret and fence
  if(N.turret){N.turret.cd-=dt;if(N.turret.cd<=0){let tg=null,ts=-1e9;for(const z of N.zs)if(!z.dead&&z.x>20&&z.x>ts){ts=z.x;tg=z;}
    if(tg&&N.ammo>=.15){N.ammo-=.15;N.turret.cd=.18;const hp=zParts(tg).h;hurtZ(tg,13,false,hp[0],hp[1]+20,1,0,{});N.fx.push({k:'tr',x1:bxAt(260)+10,y1:240,x2:hp[0],y2:hp[1]+20,life:.05,max:.05});sfx('smg');}else N.turret.cd=.3;}}
  N.fenceT=(N.fenceT||0)-dt;
  // zombies
  for(const z of N.zs){
    if(z.dead){z.dying+=dt;if(z.dying>=.42&&!z.gone){z.gone=true;stamp(()=>{floorBlob(z.x-(z.t==='dog'?0:24)*z.s,z.y,34,'rgba(60,10,8,.75)');drawZombie(z,0,{corpse:true});});}continue;}
    const D=ZT[z.t];z.hit-=dt;z.stag-=dt;z.noHeal-=dt;
    if(z.burn>0){z.burn-=dt;z.hp-=8*dt;if(Math.random()<dt*10)part(z.x+rnd(-6,6),z.y-rnd(10,50)*z.s,rnd(-10,10),rnd(-60,-20),z.y,pick(['#ff9a2e','#ffcf5a','#d24a1a']),rnd(1.4,2.6),false,.5);if(z.hp<=0){killZ(z,false,z.x,z.y-30*z.s);continue;}if(z.atk)N.bar-=.6*dt;}
    if(z.aff==='regen'&&z.noHeal<=0)z.hp=Math.min(z.max,z.hp+z.max*.05*dt);
    if(z.stuck>0){z.stuck-=dt;z.ph+=dt*2;continue;}
    const stand=(D.stand||0)*z.s,stop=bxAt(z.y)-13*z.s*z.big-z.off*z.s*(z.t==='dog'?.4:1)-stand;
    let spd=z.sp*z.s*dt*(z.stag>0?.2:1);if(N.alphas>0&&z.aff!=='alpha')spd*=1.3;if(z.boss==='butcher'&&z.hp<z.max/2){spd*=2.2;z.enr=true;}
    if(z.x<stop){z.atk=false;z.ph+=dt*(1.6+z.sp*.09);z.x+=spd;}
    else{z.x=Math.min(z.x,stop+1);z.atk=true;z.atkT-=dt;
      if(z.t==='screamer'&&!z.boss){z.callT-=dt;if(z.callT<=0){z.callT=7;for(let k=0;k<2;k++)spawnZ(null,{extra:1,x:-30-rnd(0,30)});fxText(z.x,z.y-90*z.s,'AAAAH');sfx('scream');}}
      if(z.atkT<=0){const dmg=(z.adm||D.dmg)*(hasR('lamp')?1.3:1);z.atkT=(z.ati||D.atk)*rnd(.9,1.15)*(z.enr?.6:1);if(dmg>0){N.bar-=dmg;sfx('bar');if(Math.random()<.4)sfx('splinter');}
        if(z.t==='spitter')N.fx.push({k:'tr',x1:z.x+20,y1:z.y-40*z.s,x2:bxAt(z.y),y2:z.y-30*z.s,life:.2,max:.2,col:'120,200,60'});
        if(N.forts.includes('spikes')){hurtZ(z,8,false,z.x,z.y-30*z.s,0,-1,{fire:1});if(z.t==='fat'||z.t==='bloater')z.stag=.5;}
        for(let i=0;i<3;i++)part(bxAt(z.y)-2,z.y-rnd(14,40)*z.s,rnd(-70,20),rnd(-90,-10),z.y+rnd(-2,8),pick(['#6a5038','#4e3a28','#8a6a48']),rnd(1.4,2.6),true);
        if((z.weap&&Math.random()<.17)||(z.aff==='infected'&&Math.random()<.1))hitSurvivor();}
      if(N.forts.includes('wire')&&!z.dead){z.hp-=3*dt*(z.big>1?.3:1);if(z.hp<=0)killZ(z,false,z.x,z.y-30*z.s);}
      if(N.fence&&!z.dead){if(N.fenceT<=0&&Math.random()<.02){}z.hp-=4*dt*(z.big>1?.3:1);if(z.hp<=0)killZ(z,false,z.x,z.y-30*z.s);}}
    if(z.dead)continue;
    for(const t of N.traps){if(t.used)continue;const dy=Math.abs(z.y-t.y);
      if(t.k==='bear'&&Math.abs(z.x-t.x)<14&&dy<14){t.used=true;z.stuck=z.big>1?1.5:5.5;hurtZ(z,40*tdm(),false,z.x,z.y-10,0,-1,{fire:1});sfx('trap');}
      else if(t.k==='mine'&&Math.abs(z.x-t.x)<14&&dy<16){t.used=true;explode(t.x,t.y-4,78,230*tdm());}
      else if(t.k==='wire'&&Math.abs(z.x-t.x)<22&&dy<18){z.stag=.5;z.hp-=10*dt*tdm();t.hits+=dt;if(t.hits>8)t.used=true;if(z.hp<=0)killZ(z,false,z.x,z.y-20);}}
  }
  for(const t of N.traps)if(t.chain>0){t.chain-=dt;if(t.chain<=0){t.chain=0;if(t.k==='mine')explode(t.x,t.y-4,78,230*tdm());else explode(t.x,t.y-13*SY(t.y),88,260*tdm());}}
  N.zs=N.zs.filter(z=>!z.gone);
  // particles land and stay on the floor
  for(const f of N.fx){if(f.k==='p'){f.vy+=560*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.life-=dt;if(f.y>=f.gy&&f.vy>0){f.life=0;if(f.st){const ff=f;stamp(()=>{ctx.fillStyle=ff.col;ctx.fillRect(ff.x,ff.gy,ff.sz*1.4,ff.sz*.6);});}}}else f.life-=dt;}
  N.fx=N.fx.filter(f=>f.life>0);if(N.fx.length>420)N.fx.splice(0,N.fx.length-420);
  N.shake=Math.max(0,N.shake-dt*18);
  if(N.bar<=0&&!N.over){
    if(N.second>0){N.bar=N.second;N.second=0;fxText(bxAt(260)-20,200,'SECOND LINE');N.shake=8;sfx('bad');}
    else if(N.rosary){N.rosary=false;G.rosaryUsed=true;N.bar=20;fxText(bxAt(260)-20,200,'IT HOLDS');N.shake=8;sfx('bad');}
    else{N.bar=0;N.over=1.2;N.shake=10;sfx('bad');}}
  if(N.over){N.over-=dt;if(N.over<=0){gameOver('overrun');return;}}
  const pending=(N.boss==='butcher'||N.boss==='choir')?!N.bossSpawned:(N.boss==='harbor'?!N.p3:false);
  if(!N.sched.length&&N.spawned>=N.total&&!N.zs.length&&!pending)endNight();
}
function hitSurvivor(){
  const live=N.crew.filter(c=>c.alive&&!c.tower);if(!live.length)return;const v=pick(live);
  if(v.pk.includes('tough')&&!v.saved){v.saved=true;N.saves++;v.c.hurt=.4;sfx('hit');fxText(v.x,v.y-80*v.s,v.c.n+' shrugs it off');return;}
  if(!v.wn&&!v.c.wound){v.wn=true;woundSurv(v.c);v.c.hurt=.5;sfx('hit');fxText(v.x,v.y-80*v.s,v.c.n+' is wounded');return;}
  v.alive=false;sfx('scream');addMorale(-15-(N.crew.some(c=>c.alive&&c.pk.includes('superstitious'))?10:0));
  stamp(()=>{floorBlob(v.x+20*v.s,v.y,36,'rgba(60,10,8,.8)');ctx.save();ctx.translate(v.x,v.y);ctx.scale(1,.5);ctx.rotate(1.5);drawSurvivor(0,0,v.s,v.c,Math.PI,v.id,0,{});ctx.restore();});
  fxText(v.x,v.y-80*v.s,v.c.n+' is down');
  if(hasR('lastr')){for(const o of N.crew)if(o.alive&&o!==v){o.mag=wi(o.cur).mag;o.rl=0;const tg=N.zs.filter(z=>!z.dead).sort((a,b)=>b.x-a.x)[0];if(tg){const hp=zParts(tg).h,sh=shoulder(o);o.ang=Math.atan2(hp[1]-sh.y,hp[0]-sh.x);for(let k=0;k<3;k++)shoot(o,o.cur,o.ang,{crew:1,dmg:1,spr:1.5,tx:tg.x,ty:tg.y,rngMul:1});}}fxText(bxAt(260)-40,180,'LAST ROUND');}
}
function bossLogic(dt){
  const t=G.town;if(!N.boss)return;
  if(N.boss==='butcher'&&!N.bossSpawned&&N.t>=N.bossAt){N.bossSpawned=true;N.warn=2.6;spawnZ('fat',{boss:'butcher',big:1.55,hp:1250*(1+.1*t.diff),adm:6,ati:1.4,x:-60});fxText(120,200,'THE BUTCHER');sfx('scream');}
  if(N.boss==='choir'&&!N.bossSpawned&&N.t>=N.bossAt){N.bossSpawned=true;spawnZ('screamer',{boss:'choir',big:1.25,hp:300*(1+.1*t.diff),x:-60,y:(LANE_T+LANE_B)/2});fxText(120,200,'THE CHOIR');sfx('scream');}
  if(N.boss==='harbor'&&!N.bossSpawned){N.bossSpawned=true;}
  if(N.boss==='harbor'){if(!N.p2&&N.t>=N.dur*.35){N.p2=true;spawnZ('armored',{boss:'jugg',big:1.45,hp:1100,adm:4,ati:1.4,x:-60});fxText(120,200,'THE JUGGERNAUT');sfx('scream');}
    if(!N.p3&&N.t>=N.dur*.68){N.p3=true;for(let k=0;k<3;k++)spawnZ('bloater',{extra:1,x:-40-k*50});fxText(120,200,'BLOATERS');sfx('scream');}}
  for(const z of N.zs)if(z.boss==='choir'&&!z.dead){z.callT-=dt;if(z.callT<=0){z.callT=15;for(let k=0;k<8;k++)spawnZ(k%3?'normal':'runner',{extra:1,x:-30-k*18});fxText(z.x,z.y-110*z.s,'THE CHOIR CALLS');sfx('scream');}}
}
function endNight(){
  const t=G.town;G.bar=Math.ceil(N.bar);G.kills+=N.kills;
  const used=Math.max(0,Math.round(N.ammo0-N.ammo));G.ammo=Math.max(0,Math.round(N.ammo));G.xs=Object.assign({},N.xs);G.rs=Object.assign({},N.rs);G.cond=Object.assign(G.cond,N.cond);
  if(N.mats!==undefined)G.mats=Math.max(0,Math.round(N.mats));
  const lines=[],lostIx=[],lost=[];
  N.crew.forEach(c=>{const g=G.crew[c.i];if(!c.alive){lostIx.push(c.i);lost.push(c.c.n);}else if(g){if(c.wn)woundSurv(g);g.xp=(g.xp||0)+(hasR('tags')?2:1);}});
  const broken=[];for(const id of Object.keys(G.cond))if(WEAPONS[id]&&WEAPONS[id].melee&&!WEAPONS[id].auto&&id!=='club'&&G.cond[id]<=0)broken.push(id);
  removeCrew(lostIx);G.lost+=lost.length;
  for(const tr of N.traps)if(tr.used){G.traps[tr.k]=Math.max(0,G.traps[tr.k]-1);const ix=G.placed.indexOf(tr.src);if(ix>=0)G.placed.splice(ix,1);}
  t.nights++;G.nightsWon++;
  G.noise=Math.min(3,G.noise+Math.min(2,Math.floor(N.loud/300))+(N.crew.some(c=>c.alive&&c.pk.includes('loud'))?1:0)+(hasR('stim')?1:0));
  if(lost.length===0)addMorale(8);
  if(N.boon)offerBoon(N.boon);
  lines.push('Put to rest: '+N.kills+'  /  headshots: '+N.heads+'  /  ammo used: '+used);
  if(lost.length)lines.push({ic:'surv',s:'Lost '+lost.join(' and ')+' in the night.',bad:1});
  const hurt=N.crew.filter(c=>c.alive&&c.wn).map(c=>c.c.n);if(hurt.length)lines.push({ic:'surv',s:hurt.join(' and ')+(hurt.length>1?' are':' is')+' wounded.',bad:1});
  for(const id of broken){G.weapons=G.weapons.filter(w=>w!==id);delete G.cond[id];lines.push({ic:'wp',s:'The '+WEAPONS[id].n+' has broken.',bad:1});}
  for(const dr of N.drops)lines.push(dr);
  lines.push({ic:'hp',s:'Barricade: '+G.bar+' / '+t.barMax+(G.bar<t.barMax*.5?' - it needs work':''),bad:G.bar<t.barMax*.35});
  const nn=t.nights;
  if(t.final){M.wins++;G.alive=false;hasSave=false;N=null;setState('win');sfx('dawn');try{localStorage.setItem(SAVE_KEY,JSON.stringify({M,run:null}));}catch(e){}return;}
  G.day++;G.tick=[];G.repairH=0;G.fortPlan=[];N=null;
  if(G.day>DAYS_LIMIT){gameOver('late');return;}
  for(const l of upkeep())lines.push(l);
  for(const c of G.crew){const need=c.lv===1?3:c.lv===2?6:99;if(c.xp>=need&&!G.lvq.includes(c.n))G.lvq.push(c.n);}
  if(G.hunger>=3){gameOver('starved');return;}
  queueDawnEvent();
  G.phase='day';G.dawn={n:nn,lines};setState('dawn');sfx('dawn');persist();
}

/* ---------- shared scene composition (night, prep, menu, dawn) ---------- */
function barricadeItems(L,barr,frac){for(const p of barr)L.push({y:p.y,f:()=>drawPiece(p,frac)});}
function lanternItem(L,tm){const lp=lampPos();L.push({y:lp.y,f:()=>drawLantern(lp.x,lp.y,SY(lp.y),tm)});}
function staticDefenders(L,tm){
  const pp=defPos(-1);L.push({y:pp.y,f:()=>drawSurvivor(pp.x,pp.y,SY(pp.y),YOU,Math.PI+.05,G.load.you[0]||'pistol',tm,{})});
  G.crew.forEach((c,i)=>{const p=defPos(i);L.push({y:p.y,f:()=>drawSurvivor(p.x,p.y,SY(p.y),c,Math.PI+.02*i,G.load.crew[i]||'pistol',tm,{})});});
}
function drawList(L){L.sort((a,b)=>a.y-b.y);for(const o of L)o.f();}
function lampGlow(tm,k){const lp=lampPos(),f=.07+.03*Math.sin(tm*11)*Math.sin(tm*4.7);ctx.save();ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(lp.x,lp.y-14,0,lp.x,lp.y-14,90);g.addColorStop(0,'rgba(255,190,110,'+(f*(k||1))+')');g.addColorStop(1,'rgba(255,190,110,0)');ctx.fillStyle=g;ctx.fillRect(lp.x-90,lp.y-104,180,180);ctx.restore();}

/* ---------- night rendering ---------- */
function renderNight(tm){
  btns=[];const P=N.P,S=sceneFor(G.town.inside);
  ctx.save();if(N.shake>0)ctx.translate(rnd(-N.shake,N.shake)*.5,rnd(-N.shake,N.shake)*.5);
  ctx.drawImage(S.nt,0,0,VW,VH);
  for(const t of N.traps)if(!t.used||t.k==='bear')drawTrap(t.k,t.x,t.y,SY(t.y),!t.used);
  const L=[];
  for(const z of N.zs)L.push({y:z.y,f:()=>drawZombie(z,tm)});
  barricadeItems(L,G.town.barr,N.bar/N.barMax);
  L.push({y:P.y,f:()=>drawSurvivor(P.x,P.y,P.s,P.u,P.ang,curId(),tm,{rl:P.rl,kick:P.kick})});
  for(const c of N.crew)if(c.alive)L.push({y:c.y,f:()=>{if(c.tower){ctx.fillStyle='#5a4430';ctx.fillRect(c.x-18*c.s,c.y-30*c.s,36*c.s,5*c.s);ctx.fillRect(c.x-16*c.s,c.y-26*c.s,3*c.s,26*c.s);ctx.fillRect(c.x+13*c.s,c.y-26*c.s,3*c.s,26*c.s);}drawSurvivor(c.x,c.y-(c.tower?30*c.s:0),c.s,c.c,c.ang,c.cur||c.id,tm,{rl:c.rl,kick:c.kick});}});
  lanternItem(L,tm);
  for(const f of N.fires)L.push({y:f.y,f:()=>{const a=clamp(f.t/1.2,0,1);for(let k=0;k<5;k++){const fx=f.x+Math.sin(tm*7+k*2)*f.r*.6,fy=f.y-4-((tm*30+k*17)%24);ctx.fillStyle='rgba('+(k%2?'255,170,50':'230,90,30')+','+(.55*a)+')';ctx.beginPath();ctx.ellipse(fx,fy,6-k*.4,9-k,0,0,7);ctx.fill();}}});
  if(N.turret)L.push({y:250,f:()=>drawTurret(bxAt(250)+12,250,tm)});
  if(N.forts.includes('wire')||N.fence)L.push({y:LANE_B+30,f:()=>drawFortLines()});
  drawList(L);
  for(const f of N.fx)if(f.k==='p'){ctx.fillStyle=f.col;ctx.fillRect(f.x,f.y,f.sz,f.sz);}
  ctx.drawImage(S.lt,0,0,VW,VH);
  lampGlow(tm);
  if(N.mlight>0){ctx.save();ctx.globalCompositeOperation='lighter';const a=Math.min(1,N.mlight/.07)*.22,g=ctx.createRadialGradient(N.mx,N.my,0,N.mx,N.my,220);g.addColorStop(0,'rgba(255,200,130,'+a+')');g.addColorStop(1,'rgba(255,200,130,0)');ctx.fillStyle=g;ctx.fillRect(N.mx-220,N.my-220,440,440);ctx.restore();}
  for(const f of N.fx){
    if(f.k==='tr'){ctx.strokeStyle='rgba('+(f.col||'255,226,160')+','+(.8*f.life/f.max)+')';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(f.x1,f.y1);ctx.lineTo(f.x2,f.y2);ctx.stroke();}
    else if(f.k==='fl'){const g=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,f.r*2.2);g.addColorStop(0,'rgba(255,240,190,'+(f.life/f.max)+')');g.addColorStop(1,'rgba(255,150,50,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(f.x,f.y,f.r*2.2,0,7);ctx.fill();}
    else if(f.k==='boom'){const a=1-f.life/f.max,R=f.r*(.4+a*.9),g=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,R);g.addColorStop(0,'rgba(255,235,180,'+(1-a)+')');g.addColorStop(.45,'rgba(240,120,40,'+(.75*(1-a))+')');g.addColorStop(1,'rgba(40,30,25,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(f.x,f.y,R,0,7);ctx.fill();}
    else if(f.k==='txt'){TS(f.s,f.x,f.y-(1-f.life/f.max)*20,12,'#d9c28a','center');}
  }
  ctx.restore();
  drawGrain();
  if(N.bar<N.barMax*.25){ctx.fillStyle='rgba(150,18,10,'+(.08+.06*Math.sin(tm*7))+')';ctx.fillRect(0,0,VW,VH);}
  if(N.aimP){const p=N.aimP;ctx.strokeStyle='rgba(235,225,200,.75)';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(p.x,p.y,13,0,7);ctx.moveTo(p.x-21,p.y);ctx.lineTo(p.x-6,p.y);ctx.moveTo(p.x+6,p.y);ctx.lineTo(p.x+21,p.y);ctx.moveTo(p.x,p.y-21);ctx.lineTo(p.x,p.y-6);ctx.moveTo(p.x,p.y+6);ctx.lineTo(p.x,p.y+21);ctx.stroke();ctx.fillStyle='rgba(235,225,200,.8)';ctx.fillRect(p.x-1,p.y-1,2,2);}
  renderNightHUD(tm);
}
function renderNightHUD(tm){
  const t=G.town,P=N.P;
  hudPanel(PADL,8,170,40);T('BARRICADE',PADL+10,19,10,C.dim,'left','normal');T(Math.ceil(N.bar)+' / '+N.barMax,PADL+160,19,11,N.bar<N.barMax*.3?C.red:C.txt,'right');
  bar(PADL+10,30,150,8,N.bar/N.barMax,N.bar/N.barMax>.35?'#a8884e':C.red,'rgba(0,0,0,.6)');
  hudPanel(PADL+176,8,126,40);T('DEAD',PADL+196,19,9,C.dim,'center','normal');TS(String(Math.max(0,N.total-N.kills)),PADL+196,34,15,C.txt,'center');
  icon('ammo',PADL+232,28,1,'#cfc4a8');T('AMMO',PADL+268,19,9,C.dim,'center','normal');TS(String(Math.floor(N.ammo)),PADL+268,34,15,N.ammo<15?'#d8664c':C.txt,'center');
  const pc={x:VW-PADR-20,y:28};hudPanel(pc.x-20,8,40,40);ctx.fillStyle=C.txt;ctx.fillRect(pc.x-5,pc.y-6,3.4,12);ctx.fillRect(pc.x+1.6,pc.y-6,3.4,12);
  btns.push({x:pc.x-24,y:0,w:48,h:56,fn:()=>{N.paused=true;}});
  const ns=P.slots.length,right=VW-PADR-48,avail=right-(PADL+310),sw=Math.min(140,(avail-6*(ns-1))/ns);
  P.slots.forEach((id,i)=>{const x=right-(ns-i)*(sw+6),y=8,w=wi(id),W0=WEAPONS[id],act=i===N.slot,dry=!canAfford(id),jam=P.jam[id],rk=roundFor(id);
    plate(x,y,sw,40);if(act){ctx.fillStyle='rgba(200,150,60,.85)';ctx.fillRect(x+3,y+4,4,32);sprayLine(x+10,y+37,x+sw-12,y+36,1.6,'rgba(210,160,70,.7)');}
    T(fitText(sw<110?SHORT[id]:wLabel(id),sw-(sw<100?16:44),12,'stencil'),x+12,y+12,12,dry?'#9a6a5a':act?'#e0b060':'#cfc6b2','left','stencil');if(sw>=100)T(rk!=='std'?ROUNDS[rk].l:W0.melee?'MELEE':w.auto?'AUTO':'TAP',x+sw-9,y+12,9,rk!=='std'?'#e0b060':'#8f8a80','right','normal');
    const mg=P.mags[id],rel=act&&P.rl>0,k2=W0.res;
    if(jam)T(act?'JAMMED - tap':'JAMMED',x+12,y+29,11,'#d8664c','left','stencil');
    else if(dry)T('NO AMMO',x+12,y+29,11,'#d8664c','left','stencil');
    else if(W0.melee)T(N.cond[id]!==undefined?'wear '+Math.round(100-N.cond[id])+'%':'ready',x+12,y+29,11,'#e6dcc6','left','normal');
    else if(k2&&k2!=='mats')T(Math.floor(N.xs[k2])+' '+XNAME[k2].toLowerCase(),x+12,y+29,11,'#e6dcc6','left','normal');
    else if(w.mag<=12&&!w.aoe){const bw=Math.min(9,(sw-24)/w.mag);for(let k=0;k<w.mag;k++){const bx=x+12+k*bw,full=k<mg;ctx.fillStyle=full?'#b08a40':'rgba(255,255,255,.08)';ctx.fillRect(bx,y+24,bw-3,9);if(full){ctx.fillStyle='#d8b060';ctx.beginPath();ctx.moveTo(bx,y+24);ctx.lineTo(bx+(bw-3)/2,y+20.5);ctx.lineTo(bx+bw-3,y+24);ctx.fill();ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(bx+bw-4.2,y+24,1.2,9);}}}
    else T(rel?'reloading':mg+' / '+w.mag,x+12,y+29,12,'#e6dcc6','left','normal');
    btns.push({x,y:0,w:sw,h:56,fn:()=>selectSlot(i)});});
  // survivor ability buttons
  N.crew.forEach((c,i)=>{if(!AUTO_WHEN[c.cls])return;const x=PADL+i*46,y=VH-52,ready=c.alive&&c.uses<c.max&&moraleState()>=2&&!c.fled;
    ctx.globalAlpha=c.alive?1:.4;plate(x,y,40,40);TS(CLASSES[c.cls].a.slice(0,1),x+20,y+17,17,ready?'#e0b060':'#6a655b','center');T(fitText(c.c.n,38,8,'normal'),x+20,y+32,8,c.alive?(c.wn||c.c.wound?'#d8664c':'#bdb49a'):'#8a8070','center','normal');
    if(ready&&c.want>0){ctx.strokeStyle='rgba(224,176,96,.9)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x+20,y+20,18,-Math.PI/2,-Math.PI/2+Math.PI*2*clamp(c.want/2.5,0,1));ctx.stroke();}
    ctx.globalAlpha=1;btns.push({x,y,w:40,h:40,fn:()=>{if(!useAbility(c))sfx('bad');}});});
  {const b=N.zs.find(z=>z.boss&&!z.dead);if(b){const bw=240,bx=VW/2-bw/2+30;plate(bx-6,54,bw+12,26);bar(bx,66,bw,8,b.hp/b.max,'#a8463a','rgba(0,0,0,.6)');T((BOSS_OF[b.boss]?BOSS_OF[b.boss].n:'The Juggernaut').toUpperCase(),VW/2+30,60,9.5,'#d8c8a8','center','stencil');}
   else if(N.boss==='harbor'){const bw=240,bx=VW/2-bw/2+30;plate(bx-6,54,bw+12,26);bar(bx,66,bw,8,clamp(N.t/N.dur,0,1),'#7a9a8a','rgba(0,0,0,.6)');T('BOATS LOADING',VW/2+30,60,9.5,'#d8c8a8','center','stencil');}}
  if(N.flare>0){ctx.fillStyle='rgba(255,230,170,'+Math.min(.1,N.flare*.02)+')';ctx.fillRect(0,0,VW,VH);}
  if(N.noAmmo>0){ctx.globalAlpha=clamp(N.noAmmo,0,1);TS('OUT OF AMMO',VW/2+40,78,18,'#d8664c','center');ctx.globalAlpha=1;}
  const rc={x:VW-PADR-34,y:VH-40,r:28},id=curId(),need=P.mags[id]<wi(id).mag;
  ctx.globalAlpha=need||P.rl>0?1:.55;
  ell(rc.x+2,rc.y+3,rc.r,rc.r,0,'rgba(0,0,0,.55)');{const g=ctx.createRadialGradient(rc.x-8,rc.y-8,2,rc.x,rc.y,rc.r);g.addColorStop(0,'#6c6f70');g.addColorStop(1,'#2c2f31');ctx.fillStyle=g;ctx.beginPath();ctx.arc(rc.x,rc.y,rc.r,0,7);ctx.fill();}
  ctx.strokeStyle='rgba(0,0,0,.7)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(rc.x,rc.y,rc.r-5,0,7);ctx.stroke();for(let k=0;k<8;k++){const a=k/8*Math.PI*2;rivet(rc.x+Math.cos(a)*(rc.r-2.5),rc.y+Math.sin(a)*(rc.r-2.5));}
  ell(rc.x+rc.r*.35,rc.y+rc.r*.3,7,4,.6,'rgba(120,60,25,.35)');
  if(P.rl>0){ctx.beginPath();ctx.arc(rc.x,rc.y,rc.r-9,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-P.rl/wi(P.rlId).rel));ctx.strokeStyle='#d8a850';ctx.lineWidth=4;ctx.stroke();}
  TS('RELOAD',rc.x,rc.y+1,10.5,'#e6dcc6','center');ctx.globalAlpha=1;btns.push({x:rc.x-34,y:rc.y-34,w:68,h:68,fn:startReload});
  if(N.warn>0){ctx.globalAlpha=clamp(N.warn,0,1);TS('THEY ARE COMING IN NUMBERS',VW/2-60,VH*.2,19,'#c8583c','center');ctx.globalAlpha=1;}
  if(N.banner>0){const a=clamp(N.banner/.6,0,1);ctx.globalAlpha=a;ctx.fillStyle='rgba(0,0,0,.65)';jagRect(-10,VH*.3,VW+20,92,6,srand(3));ctx.fill();
    TS(t.final?'THE LAST STAND':'NIGHT '+(t.nights+1),VW/2,VH*.3+34,36,'#d8a04a','center');sprayLine(VW/2-110,VH*.3+56,VW/2+110,VH*.3+55,2,'rgba(170,50,35,.8)');
    T(t.final?'Hold the terminal until the boats are loaded.':'Holed up in '+INT[t.inside].where+'. '+N.total+' dead are coming.',VW/2,VH*.3+74,13,'#d8cfb8','center','normal');ctx.globalAlpha=1;}
  if(N.over>0)TS('THE BARRICADE HAS FALLEN',VW/2,VH*.45,32,'#c8432e','center');
  if(N.paused){const m=modalCard(300,190);TS('PAUSED',m.x+150,m.y+36,26,C.txt,'center');
    btn(m.x+40,m.y+70,220,44,'Resume',()=>{N.paused=false;},{sz:17});
    btn(m.x+40,m.y+124,220,44,'Quit to menu',()=>{N=null;setState('menu');persist();},{sz:15,tc:C.red});}
}
