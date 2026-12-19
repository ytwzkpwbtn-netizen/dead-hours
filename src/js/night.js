/* ---------- night phase: the dead cross the room toward the barricade ---------- */
const YOU={sk:0,jk:0,pn:0,pack:true,cap:'#3b4232',hair:'#2b2118'};
const DEF_P=[54,262],CREW_POS=[[40,168],[92,214],[44,332],[96,374]];
function defPos(i){const p=i<0?DEF_P:CREW_POS[i%4];return{x:bxAt(p[1])+p[0],y:p[1]};}

function zombiePool(d,nights){
  const p=[['normal',100]];
  if(d>=1||nights>=2)p.push(['runner',d>=1?26+d*4:8]);
  if(d>=1)p.push(['dog',9+d*2]);
  if(d>=2)p.push(['fat',7+d*2]);
  if(d>=2.7)p.push(['armored',9+d*2]);
  return p;
}
function pickZ(pool){let t=0;for(const e of pool)t+=e[1];let r=Math.random()*t;for(const e of pool){r-=e[1];if(r<=0)return e[0];}return'normal';}
function spawnZ(){
  const d=G.town.diff,t=pickZ(zombiePool(d,G.town.nights)),D=ZT[t],y=rnd(LANE_T,LANE_B);
  const run=t==='normal'&&Math.random()<.09+d*.01,hp=D.hp*(1+.2*d)*(run?.85:1);
  const weap=(t==='normal'||t==='runner')&&d>=2&&Math.random()<.07+.05*(d-2)?pick(['sledge','machete']):null;
  N.zs.push(Object.assign(zLook(t),{t,x:-30-rnd(0,40),y,s:SY(y),hp,max:hp,sp:D.sp*(1+d*.08)*rnd(.86,1.14)*(run?2.5:1),run,weap,
    ph:Math.random()*6,hit:0,stuck:0,stag:0,atkT:rnd(.1,D.atk),off:rnd(0,20),dead:false,dying:0,atk:false}));
  N.spawned++;
}
function nightTotal(t){let total=Math.round((NIGHT_K[0]+NIGHT_K[1]*t.diff+NIGHT_K[2]*t.diff*t.diff+2*t.nights)*(.85+.3*t.pop));if(t.final)total=Math.round(total*1.2);return total;}
const NIGHT_K=[17,11,1.8];
function ammoCost(id){const w=WEAPONS[id];return w.inf?0:w.ac!==undefined?w.ac:w.auto?AMMO_AUTO:1;}
const AMMO_AUTO=.34,CREW_AMMO=.5;
function payAmmo(cost){if(cost<=0)return true;if(N.ammo<cost-1e-9)return false;N.ammo-=cost;return true;}
function startNight(){
  validateLoad();const t=G.town,d=t.diff;G.newW=[];
  sceneFor(t.inside);resetDecals();
  const total=nightTotal(t),dur=44+d*2,sched=[];for(let i=0;i<total;i++)sched.push(rnd(1.5,dur));
  const swarm=dur*.62;for(let i=0;i<Math.floor(total*.14);i++)sched[i]=swarm+rnd(-1.2,1.2);
  sched.sort((a,b)=>a-b);
  const slots=G.load.you.filter(Boolean);if(!slots.some(id=>WEAPONS[id].inf))slots.push('pistol');
  const pp=defPos(-1);
  N={t:0,banner:2.8,total,spawned:0,kills:0,heads:0,zs:[],fx:[],bar:G.bar,barMax:t.barMax,shake:0,sched,paused:false,over:0,swarmAt:swarm,warn:0,mlight:0,mx:0,my:0,
    aimP:null,tapBuf:0,slot:0,ammo:G.ammo,ammo0:G.ammo,noAmmo:0,saves:0,
    P:{x:pp.x,y:pp.y,s:SY(pp.y),u:Object.assign({hurt:0},YOU),slots,mags:{},cd:0,rl:0,sw:0,ang:Math.PI,kick:0},
    crew:G.crew.map((c,i)=>{const id=G.load.crew[i]||'pistol',p=defPos(i);return{i,c:Object.assign({hurt:0},c),id,cur:id,x:p.x,y:p.y,s:SY(p.y),mag:WEAPONS[id].mag,cd:rnd(.3,1.2),rl:0,ang:Math.PI,alive:true,fled:false,kick:0,pk:c.perks||[]};}),
    traps:G.placed.map(p=>({k:p.k,x:p.x,y:p.y,used:false,src:p}))};
  slots.forEach(id=>N.P.mags[id]=WEAPONS[id].mag);
  setState('night');sfx('night');
}
function curId(){return N.P.slots[N.slot]||N.P.slots[0];}
function shoulder(u){return{x:u.x-1.8*u.s,y:u.y-62*u.s};}
function startReload(){const P=N.P,id=curId(),w=WEAPONS[id];if(P.rl>0||P.mags[id]>=w.mag)return;P.rl=w.rel;P.rlId=id;sfx('reload');}
function selectSlot(i){const P=N.P;if(i===N.slot||!P.slots[i])return;if(ammoCost(P.slots[i])>N.ammo){N.noAmmo=1.2;sfx('bad');return;}N.slot=i;P.sw=.35;P.rl=0;N.tapBuf=0;sfx('tap');}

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
function hurtZ(z,d,head,hx,hy,dx,dy){
  if(z.dead)return;const D=ZT[z.t];
  const dm=d*(head?(D.armor?1.3:2.2):(D.armor||1));
  z.hp-=dm;z.hit=.06;sfx(head?'head':'hit');
  if(!z.atk){z.x-=Math.min(7,dm*.07)*z.s;z.stag=.16;}
  for(let i=0;i<(head?8:4);i++)part(hx,hy,dx*rnd(30,140)+rnd(-50,50),rnd(-150,-10),z.y+rnd(-4,5),i%3?'#6e1712':'#8e2218',rnd(1.6,2.8),true);
  if(head)N.fx.push({k:'txt',x:z.x,y:hy-16,s:'HEADSHOT',life:.75,max:.75});
  if(z.hp<=0){z.dead=true;z.dying=.001;N.kills++;if(head)N.heads++;sfx('kill');for(let i=0;i<12;i++)part(hx,hy,rnd(-110,60),rnd(-170,-20),z.y+rnd(-5,6),'#6e1712',rnd(2,3.4),true);}
}
function explode(x,y,r,dmg){
  sfx('boom');N.shake=9;N.fx.push({k:'boom',x,y,r,life:.5,max:.5});N.mlight=.25;N.mx=x;N.my=y;
  stamp(()=>floorBlob(x,y+16,r*.9,'rgba(8,6,4,.55)'));
  for(let i=0;i<14;i++)part(x,y,rnd(-200,200),rnd(-260,-40),y+rnd(5,30),pick(['#3a3430','#5a4a3a','#2a2624']),rnd(1.5,3),true);
  for(const z of N.zs){if(z.dead)continue;const d=Math.hypot(z.x-x,(z.y-30*z.s)-y);if(d<r)hurtZ(z,dmg*(1-d/r*.6),false,z.x,z.y-30*z.s,0,-1);}
  for(const t of N.traps)if(!t.used&&t.k==='gas'){const d=Math.hypot(t.x-x,t.y-13-y);if(d<r*.9&&d>3){t.used=true;t.chain=.15;}}
}
function shoot(src,id,ang,opt){
  const w=WEAPONS[id],sh=shoulder(src),dx0=Math.cos(ang),dy0=Math.sin(ang),len=muzzleOff(id)*src.s;
  const mx=sh.x+dx0*len,my=sh.y+dy0*len;src.kick=1;
  if(w.aoe){
    let best=w.rng,hx=mx+dx0*w.rng,hy=my+dy0*w.rng;
    for(const z of N.zs){if(z.dead)continue;const r=rayZombie(mx,my,dx0,dy0,w.rng,z);if(r&&r.t<best){best=r.t;hx=mx+dx0*r.t;hy=my+dy0*r.t;}}
    N.fx.push({k:'tr',x1:mx,y1:my,x2:hx,y2:hy,life:.12,max:.12,col:'255,170,80'});explode(hx,hy,w.aoe.r,w.aoe.d);return;}
  for(let p=0;p<w.pel;p++){
    const a=ang+rnd(-w.spr,w.spr)*(opt.spr||1),dx=Math.cos(a),dy=Math.sin(a),hits=[];
    for(const z of N.zs){if(z.dead)continue;const r=rayZombie(mx,my,dx,dy,w.rng,z);if(r)hits.push({z,t:r.t,head:r.head});}
    hits.sort((a,b)=>a.t-b.t);let end=w.rng,dm=w.dmg*(opt.dmg||1);
    for(let k=0;k<Math.min(w.pierce,hits.length);k++){const h=hits[k];hurtZ(h.z,dm,h.head,mx+dx*h.t,my+dy*h.t,dx,dy);end=h.t;dm*=.62;}
    for(const t of N.traps){if(t.used||t.k!=='gas')continue;const ts=SY(t.y),cy=t.y-13*ts,r=rayCircle(mx,my,dx,dy,t.x,cy,10*ts,end);if(r!==null){t.used=true;explode(t.x,cy,88,260);}}
    if(!w.melee||p===0)N.fx.push({k:'tr',x1:mx,y1:my,x2:mx+dx*end,y2:my+dy*end,life:.055,max:.055,col:'255,226,160'});
  }
  N.fx.push({k:'fl',x:mx,y:my,life:.06,max:.06,r:(w.kind==='mini'?10:7)*src.s});
  N.mlight=Math.max(N.mlight,w.kind==='saw'?0:.07);N.mx=mx;N.my=my;sfx(w.snd);
  if(w.snd==='shotgun'||w.snd==='revolver'||w.snd==='rifle')N.shake=Math.max(N.shake,2.2);
  if(w.kind!=='saw'&&w.kind!=='bow')part(sh.x+6*src.s,sh.y+3,rnd(10,60),rnd(-110,-50),src.y+rnd(-4,6),'#b0903e',2.2,true,2);
}

/* ---------- update ---------- */
function updateNight(dt){
  if(N.paused)return;
  if(N.banner>0){N.banner-=dt;return;}
  N.t+=dt;N.tapBuf=Math.max(0,N.tapBuf-dt);N.noAmmo=Math.max(0,N.noAmmo-dt);N.warn=Math.max(0,N.warn-dt);N.mlight=Math.max(0,N.mlight-dt);
  while(N.sched.length&&N.sched[0]<=N.t){N.sched.shift();spawnZ();}
  if(!N.warned&&N.t>N.swarmAt-3){N.warned=true;N.warn=2.4;sfx('groan');setTimeout(()=>sfx('groan'),300);}
  if(Math.random()<dt*.5*Math.min(1,N.zs.length/6))sfx('groan');
  // player
  const P=N.P,id=curId(),w=WEAPONS[id];P.cd-=dt;P.sw-=dt;P.u.hurt-=dt;P.kick=Math.max(0,P.kick-dt*9);
  if(P.rl>0){P.rl-=dt;if(P.rl<=0)P.mags[P.rlId]=WEAPONS[P.rlId].mag;}
  const aim=BOT&&BOT.ax!==undefined?{x:BOT.ax,y:BOT.ay,on:BOT.fire,tap:BOT.tap}:(N.aimP?{x:N.aimP.x,y:N.aimP.y,on:true}:null);
  if(aim){const sh=shoulder(P);P.ang=Math.atan2(aim.y-sh.y,Math.min(aim.x,sh.x-24)-sh.x);}
  if(aim&&aim.on&&P.cd<=0&&P.rl<=0&&P.sw<=0&&(w.auto||N.tapBuf>0||aim.tap)){
    if(P.mags[id]>0){if(payAmmo(ammoCost(id))){shoot(P,id,P.ang,{});P.mags[id]--;P.cd=1/w.rate;N.tapBuf=0;if(P.mags[id]<=0)startReload();}
      else{N.noAmmo=1.6;P.cd=.4;N.tapBuf=0;sfx('reload');const sa=P.slots.findIndex(s=>WEAPONS[s].inf);if(sa>=0&&sa!==N.slot)selectSlot(sa);}}
    else startReload();
  }
  if(P.mags[id]<=0&&P.rl<=0)startReload();
  // crew
  for(const c of N.crew){
    if(!c.alive)continue;c.c.hurt-=dt;c.kick=Math.max(0,c.kick-dt*9);c.fled=N.bar<6;if(c.fled)continue;
    const thr=c.pk.includes('thrifty')?.5:1,want=ammoCost(c.id)*CREW_AMMO*thr>N.ammo?'pistol':c.id;
    if(want!==c.cur){c.cur=want;c.mag=WEAPONS[want].mag;c.rl=0;}
    const cw=WEAPONS[c.cur],quick=c.pk.includes('quick'),ace=c.pk.includes('marksman');c.cd-=dt;
    if(c.rl>0){c.rl-=dt;if(c.rl<=0)c.mag=cw.mag;continue;}
    if(c.cd>0)continue;
    let tg=null,tx=-1e9;for(const z of N.zs){if(z.dead||z.x<20)continue;if(z.x>tx&&c.x-z.x<cw.rng){tx=z.x;tg=z;}}
    if(tg&&payAmmo(ammoCost(c.cur)*CREW_AMMO*thr)){const sh=shoulder(c),hp=zParts(tg).h;c.ang=Math.atan2(hp[1]+12*tg.s-sh.y,hp[0]-sh.x);shoot(c,c.cur,c.ang,{spr:ace?.9:1.9,dmg:ace?1.15:.9});c.mag--;
      c.cd=(1/(cw.rate*.32)+rnd(.2,.7))*(quick?.8:1);if(c.mag<=0)c.rl=cw.rel*1.6*(quick?.5:1);}
  }
  // zombies
  for(const z of N.zs){
    if(z.dead){z.dying+=dt;if(z.dying>=.42&&!z.gone){z.gone=true;stamp(()=>{floorBlob(z.x-(z.t==='dog'?0:24)*z.s,z.y,34,'rgba(60,10,8,.75)');drawZombie(z,0,{corpse:true});});}continue;}
    const D=ZT[z.t];z.hit-=dt;z.stag-=dt;
    if(z.stuck>0){z.stuck-=dt;z.ph+=dt*2;continue;}
    const stop=bxAt(z.y)-13*z.s-z.off*z.s*(z.t==='dog'?.4:1);
    if(z.x<stop){z.atk=false;z.ph+=dt*(1.6+z.sp*.09);z.x+=z.sp*z.s*dt*(z.stag>0?.2:1);}
    else{z.x=Math.min(z.x,stop+1);z.atk=true;z.atkT-=dt;
      if(z.atkT<=0){z.atkT=D.atk*rnd(.9,1.15);N.bar-=D.dmg;sfx('bar');if(Math.random()<.4)sfx('splinter');
        for(let i=0;i<3;i++)part(bxAt(z.y)-2,z.y-rnd(14,40)*z.s,rnd(-70,20),rnd(-90,-10),z.y+rnd(-2,8),pick(['#6a5038','#4e3a28','#8a6a48']),rnd(1.4,2.6),true);
        if(z.weap&&Math.random()<.17){const live=N.crew.filter(c=>c.alive);if(live.length){const v=pick(live);
          if(v.pk.includes('tough')&&!v.saved){v.saved=true;N.saves++;v.c.hurt=.4;sfx('hit');N.fx.push({k:'txt',x:v.x,y:v.y-80*v.s,s:v.c.n+' shrugs it off',life:1.6,max:1.6});}else{v.alive=false;sfx('scream');
          stamp(()=>{floorBlob(v.x+20*v.s,v.y,36,'rgba(60,10,8,.8)');ctx.save();ctx.translate(v.x,v.y);ctx.scale(1,.5);ctx.rotate(1.5);drawSurvivor(0,0,v.s,v.c,Math.PI,v.id,0,{});ctx.restore();});
          N.fx.push({k:'txt',x:v.x,y:v.y-80*v.s,s:v.c.n+' is down',life:1.6,max:1.6});}}}}}
    for(const t of N.traps){if(t.used)continue;const dy=Math.abs(z.y-t.y);
      if(t.k==='bear'&&Math.abs(z.x-t.x)<14&&dy<14){t.used=true;z.stuck=5.5;hurtZ(z,40,false,z.x,z.y-10,0,-1);sfx('trap');}
      else if(t.k==='mine'&&Math.abs(z.x-t.x)<14&&dy<16){t.used=true;explode(t.x,t.y-4,78,230);}}
  }
  for(const t of N.traps)if(t.chain>0){t.chain-=dt;if(t.chain<=0){t.chain=0;explode(t.x,t.y-13*SY(t.y),88,260);}}
  N.zs=N.zs.filter(z=>!z.gone);
  // particles land and stay on the floor
  for(const f of N.fx){if(f.k==='p'){f.vy+=560*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.life-=dt;if(f.y>=f.gy&&f.vy>0){f.life=0;if(f.st){const ff=f;stamp(()=>{ctx.fillStyle=ff.col;ctx.fillRect(ff.x,ff.gy,ff.sz*1.4,ff.sz*.6);});}}}else f.life-=dt;}
  N.fx=N.fx.filter(f=>f.life>0);if(N.fx.length>420)N.fx.splice(0,N.fx.length-420);
  N.shake=Math.max(0,N.shake-dt*18);
  if(N.bar<=0&&!N.over){N.bar=0;N.over=1.2;N.shake=10;sfx('bad');}
  if(N.over){N.over-=dt;if(N.over<=0){gameOver('overrun');return;}}
  if(!N.sched.length&&N.spawned>=N.total&&!N.zs.length)endNight();
}
function endNight(){
  const t=G.town;G.bar=Math.ceil(N.bar);G.kills+=N.kills;
  const used=Math.max(0,Math.round(N.ammo0-N.ammo));G.ammo=Math.max(0,Math.round(N.ammo));
  const lostIx=[],lost=[];N.crew.forEach(c=>{if(!c.alive){lostIx.push(c.i);lost.push(c.c.n);}});removeCrew(lostIx);G.lost+=lost.length;
  for(const tr of N.traps)if(tr.used){G.traps[tr.k]=Math.max(0,G.traps[tr.k]-1);const ix=G.placed.indexOf(tr.src);if(ix>=0)G.placed.splice(ix,1);}
  t.nights++;G.nightsWon++;
  const lines=['Put to rest: '+N.kills+'  /  headshots: '+N.heads+'  /  ammo used: '+used];
  if(lost.length)lines.push({ic:'surv',s:'Lost '+lost.join(' and ')+' in the night.',bad:1});
  lines.push({ic:'hp',s:'Barricade: '+G.bar+' / '+t.barMax+(G.bar<t.barMax*.5?' - it needs work':''),bad:G.bar<t.barMax*.35});
  const nn=t.nights;
  if(t.final){M.wins++;G.alive=false;hasSave=false;N=null;setState('win');sfx('dawn');try{localStorage.setItem(SAVE_KEY,JSON.stringify({M,run:null}));}catch(e){}return;}
  G.day++;G.tick=[];G.repairH=0;N=null;
  if(G.day>DAYS_LIMIT){gameOver('late');return;}
  for(const l of upkeep())lines.push(l);
  if(G.hunger>=3){gameOver('starved');return;}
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
  for(const c of N.crew)if(c.alive)L.push({y:c.y,f:()=>drawSurvivor(c.x,c.y,c.s,c.c,c.ang,c.cur||c.id,tm,{rl:c.rl,kick:c.kick})});
  lanternItem(L,tm);drawList(L);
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
  P.slots.forEach((id,i)=>{const x=right-(ns-i)*(sw+6),y=8,w=WEAPONS[id],act=i===N.slot,dry=ammoCost(id)>N.ammo;
    plate(x,y,sw,40);if(act){ctx.fillStyle='rgba(200,150,60,.85)';ctx.fillRect(x+3,y+4,4,32);sprayLine(x+10,y+37,x+sw-12,y+36,1.6,'rgba(210,160,70,.7)');}
    T(fitText(sw<110?SHORT[id]:w.n,sw-(sw<100?16:44),12,'stencil'),x+12,y+12,12,dry?'#9a6a5a':act?'#e0b060':'#cfc6b2','left','stencil');if(sw>=100)T(w.auto?'AUTO':'TAP',x+sw-9,y+12,9,'#8f8a80','right','normal');
    const mg=P.mags[id],rel=act&&P.rl>0;
    if(dry)T('NO AMMO',x+12,y+29,11,'#d8664c','left','stencil');
    else if(w.mag<=12&&!w.aoe){const bw=Math.min(9,(sw-24)/w.mag);for(let k=0;k<w.mag;k++){const bx=x+12+k*bw,full=k<mg;ctx.fillStyle=full?'#b08a40':'rgba(255,255,255,.08)';ctx.fillRect(bx,y+24,bw-3,9);if(full){ctx.fillStyle='#d8b060';ctx.beginPath();ctx.moveTo(bx,y+24);ctx.lineTo(bx+(bw-3)/2,y+20.5);ctx.lineTo(bx+bw-3,y+24);ctx.fill();ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(bx+bw-4.2,y+24,1.2,9);}}}
    else T(rel?'reloading':mg+' / '+w.mag,x+12,y+29,12,'#e6dcc6','left','normal');
    btns.push({x,y:0,w:sw,h:56,fn:()=>selectSlot(i)});});
  if(N.noAmmo>0){ctx.globalAlpha=clamp(N.noAmmo,0,1);TS('OUT OF AMMO',VW/2+40,78,18,'#d8664c','center');ctx.globalAlpha=1;}
  const rc={x:VW-PADR-34,y:VH-40,r:28},id=curId(),need=P.mags[id]<WEAPONS[id].mag;
  ctx.globalAlpha=need||P.rl>0?1:.55;
  ell(rc.x+2,rc.y+3,rc.r,rc.r,0,'rgba(0,0,0,.55)');{const g=ctx.createRadialGradient(rc.x-8,rc.y-8,2,rc.x,rc.y,rc.r);g.addColorStop(0,'#6c6f70');g.addColorStop(1,'#2c2f31');ctx.fillStyle=g;ctx.beginPath();ctx.arc(rc.x,rc.y,rc.r,0,7);ctx.fill();}
  ctx.strokeStyle='rgba(0,0,0,.7)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(rc.x,rc.y,rc.r-5,0,7);ctx.stroke();for(let k=0;k<8;k++){const a=k/8*Math.PI*2;rivet(rc.x+Math.cos(a)*(rc.r-2.5),rc.y+Math.sin(a)*(rc.r-2.5));}
  ell(rc.x+rc.r*.35,rc.y+rc.r*.3,7,4,.6,'rgba(120,60,25,.35)');
  if(P.rl>0){ctx.beginPath();ctx.arc(rc.x,rc.y,rc.r-9,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-P.rl/WEAPONS[P.rlId].rel));ctx.strokeStyle='#d8a850';ctx.lineWidth=4;ctx.stroke();}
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
