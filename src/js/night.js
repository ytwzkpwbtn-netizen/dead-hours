/* ---------- night phase: side-on barricade defence ---------- */
const LANE_T=262,LANE_B=352;
function NB_X(){return VW-236;}
function SY(y){return .8+.4*clamp((y-LANE_T)/(LANE_B-LANE_T),0,1);}
const CREW_POS=[[62,272],[108,300],[66,342],[122,330]];
const YOU={sk:0,jk:0,pn:0,pack:true,cap:'#3a4f6a',hair:'#2b2118'};
const PY=316;

function zombiePool(stage,nights){
  const p=[['normal',100]];
  if(stage>=1||nights>=2)p.push(['runner',stage>=1?26+stage*4:8]);
  if(stage>=1)p.push(['dog',9+stage*2]);
  if(stage>=2)p.push(['fat',7+stage*2]);
  if(stage>=3)p.push(['armored',9+stage*2]);
  return p;
}
function pickZ(pool){let t=0;for(const e of pool)t+=e[1];let r=Math.random()*t;for(const e of pool){r-=e[1];if(r<=0)return e[0];}return'normal';}
function spawnZ(){
  const stage=G.town.stage,t=pickZ(zombiePool(stage,G.town.nights)),D=ZT[t],y=rnd(LANE_T,LANE_B);
  const run=(t==='normal'||t==='armored')&&t!=='armored'&&Math.random()<.09+stage*.01;
  const hp=D.hp*(1+.2*stage)*(run?.85:1);
  const weap=(t==='normal'||t==='runner')&&stage>=2&&Math.random()<.07+.05*(stage-2)?pick(['sledge','machete']):null;
  const dec=[];for(let i=0,n=ri(0,3);i<n;i++)dec.push([rnd(-6,6),rnd(-20,-4),rnd(2,4)]);
  const z={t,x:-50-rnd(0,30),y,s:SY(y),hp,max:hp,sp:D.sp*(1+stage*.08)*rnd(.86,1.14)*(run?2.5:1),run,weap,col:shade(D.col,ri(-18,18)),cl:ri(0,5),dec,hair:pick(['#2b2418','#4a3a22','#1d1d1d','#6a5a3a']),
    ph:Math.random()*6,hit:0,stuck:0,atkT:rnd(.1,D.atk),off:rnd(0,22),dead:false};
  N.zs.push(z);N.spawned++;
}
function startNight(){
  validateLoad();const t=G.town,stage=t.stage,bx=NB_X();
  let total=Math.round((17+11*stage+2*stage*stage+2*t.nights)*(.85+.3*t.pop));if(t.final)total=Math.round(total*1.25);
  const dur=44+stage*2,sched=[];for(let i=0;i<total;i++)sched.push(rnd(1.5,dur));
  for(let i=0;i<Math.floor(total*.14);i++)sched[i]=dur*.62+rnd(-1.2,1.2);   // a swarm
  sched.sort((a,b)=>a-b);
  const mk=(id)=>({id,mag:WEAPONS[id].mag});
  const slots=G.load.you.filter(Boolean);
  N={t:0,banner:2.8,total,spawned:0,kills:0,heads:0,zs:[],fx:[],bar:G.bar,barMax:t.barMax,shake:0,sched,paused:false,over:0,
    aimP:null,tapBuf:0,slot:0,
    P:{x:bx+44,y:PY,s:SY(PY),u:Object.assign({hurt:0,mv:false},YOU),slots,mags:{},cd:0,rl:0,sw:0,ang:Math.PI,flash:0},
    crew:G.crew.map((c,i)=>{const id=G.load.crew[i]||'pistol',p=CREW_POS[i%4];return{i,c:Object.assign({hurt:0},c),id,x:bx+p[0],y:p[1],s:SY(p[1]),mag:WEAPONS[id].mag,cd:rnd(.3,1.2),rl:0,ang:Math.PI,alive:true,fled:false,flash:0};}),
    traps:G.placed.map(p=>({k:p.k,x:p.x,y:p.y,used:false,src:p}))};
  slots.forEach(id=>N.P.mags[id]=WEAPONS[id].mag);
  setState('night');sfx('night');
}
function curId(){return N.P.slots[N.slot]||N.P.slots[0];}
function shoulder(u){return{x:u.x-1*u.s,y:u.y-45*u.s};}
function startReload(){const P=N.P,id=curId(),w=WEAPONS[id];if(P.rl>0||P.mags[id]>=w.mag)return;P.rl=w.rel;P.rlId=id;sfx('reload');}
function selectSlot(i){const P=N.P;if(i===N.slot||!P.slots[i])return;N.slot=i;P.sw=.35;P.rl=0;N.tapBuf=0;sfx('tap');}

/* ---------- ray / damage ---------- */
function rayCircle(ox,oy,dx,dy,cx,cy,r,range){const t=(cx-ox)*dx+(cy-oy)*dy;if(t<0||t>range)return null;const px=ox+dx*t-cx,py=oy+dy*t-cy,d2=px*px+py*py;if(d2>r*r)return null;return t-Math.sqrt(r*r-d2);}
function rayZombie(ox,oy,dx,dy,range,z){
  const D=ZT[z.t],S=z.s*D.sz;
  const hc=D.head,th=rayCircle(ox,oy,dx,dy,z.x+hc[0]*S,z.y+hc[1]*S,hc[2]*S*1.15,range);
  if(th!==null)return{t:th,head:true};
  const b=D.body;let best=null;
  for(let i=0;i<=6;i++){const f=i/6,t=rayCircle(ox,oy,dx,dy,z.x+(b[0]+(b[2]-b[0])*f)*S,z.y+(b[1]+(b[3]-b[1])*f)*S,b[4]*S,range);if(t!==null&&(best===null||t<best))best=t;}
  return best===null?null:{t:best,head:false};
}
function hurtZ(z,d,head,hx,hy,dx,dy){
  if(z.dead)return;const D=ZT[z.t];
  let dm=d*(head?(D.armor?1.3:2.2):(D.armor||1));
  z.hp-=dm;z.hit=.07;if(head)sfx('head');else sfx('hit');
  for(let i=0;i<(head?7:3);i++)N.fx.push({k:'p',x:hx,y:hy,vx:dx*rnd(20,120)+rnd(-60,60),vy:rnd(-130,-10),life:rnd(.3,.7),col:i%3?'#8e1d17':'#b52a20'});
  if(head)N.fx.push({k:'txt',x:z.x,y:hy-14,s:'HEADSHOT',life:.8,max:.8});
  if(z.hp<=0){z.dead=true;N.kills++;if(head)N.heads++;sfx('kill');N.fx.push({k:'blood',x:z.x,y:z.y,life:1});for(let i=0;i<10;i++)N.fx.push({k:'p',x:hx,y:hy,vx:rnd(-90,90),vy:rnd(-160,-20),life:rnd(.4,.9),col:'#8e1d17'});}
}
function explode(x,y,r,dmg){
  sfx('boom');N.shake=9;N.fx.push({k:'boom',x,y,r,life:.45,max:.45});
  for(const z of N.zs){if(z.dead)continue;const d=Math.hypot(z.x-x,(z.y-26*z.s)-y);if(d<r){hurtZ(z,dmg*(1-d/r*.6),false,z.x,z.y-30*z.s,0,-1);}}
  for(const t of N.traps)if(!t.used&&t.k==='gas'&&Math.hypot(t.x-x,t.y-12-y)<r*.9&&Math.hypot(t.x-x,t.y-12-y)>3){t.used=true;t.chain=.15;}
}
/* one trigger pull. src has x,y,s; ang = world angle; opt: spr multiplier, dmg multiplier */
function shoot(src,id,ang,opt){
  const w=WEAPONS[id],sh=shoulder(src),dx0=Math.cos(ang),dy0=Math.sin(ang),len=(w.len+4)*src.s;
  const mx=sh.x+dx0*len,my=sh.y+dy0*len;
  if(w.aoe){ // rocket: detonates on the first zombie in line, or at max range
    let best=w.rng,hx=mx+dx0*w.rng,hy=my+dy0*w.rng;
    for(const z of N.zs){if(z.dead)continue;const r=rayZombie(mx,my,dx0,dy0,w.rng,z);if(r&&r.t<best){best=r.t;hx=mx+dx0*r.t;hy=my+dy0*r.t;}}
    N.fx.push({k:'tr',x1:mx,y1:my,x2:hx,y2:hy,life:.12,max:.12,col:'255,170,80'});explode(hx,hy,w.aoe.r,w.aoe.d);return;}
  for(let p=0;p<w.pel;p++){
    const a=ang+rnd(-w.spr,w.spr)*(opt.spr||1),dx=Math.cos(a),dy=Math.sin(a),hits=[];
    for(const z of N.zs){if(z.dead)continue;const r=rayZombie(mx,my,dx,dy,w.rng,z);if(r)hits.push({z,t:r.t,head:r.head});}
    hits.sort((a,b)=>a.t-b.t);let end=w.rng,dm=w.dmg*(opt.dmg||1);
    for(let k=0;k<Math.min(w.pierce,hits.length);k++){const h=hits[k];hurtZ(h.z,dm,h.head,mx+dx*h.t,my+dy*h.t,dx,dy);end=h.t;dm*=.62;}
    for(const t of N.traps){if(t.used||t.k!=='gas')continue;const cy=t.y-13*SY(t.y),r=rayCircle(mx,my,dx,dy,t.x,cy,11,end);if(r!==null){t.used=true;explode(t.x,cy,88,260);}}
    if(!w.melee||p===0)N.fx.push({k:'tr',x1:mx,y1:my,x2:mx+dx*end,y2:my+dy*end,life:.06,max:.06,col:'255,236,170'});
  }
  N.fx.push({k:'fl',x:mx,y:my,life:.06,max:.06,r:w.kind==='mini'?10:7});src.flash=.06;sfx(w.snd);
  if(w.snd==='shotgun'||w.snd==='revolver')N.shake=Math.max(N.shake,2.5);
  if(w.kind!=='saw'&&w.kind!=='bow')N.fx.push({k:'p',x:sh.x-8,y:sh.y+4,vx:rnd(-40,-10),vy:rnd(-90,-40),life:.5,col:'#d8b050',sq:1});
}

/* ---------- night update ---------- */
function updateNight(dt){
  if(N.paused)return;
  if(N.banner>0){N.banner-=dt;return;}
  const bx=NB_X();N.t+=dt;N.tapBuf=Math.max(0,N.tapBuf-dt);
  while(N.sched.length&&N.sched[0]<=N.t){N.sched.shift();spawnZ();}
  // player
  const P=N.P,id=curId(),w=WEAPONS[id];P.cd-=dt;P.sw-=dt;P.flash-=dt;P.u.hurt-=dt;
  if(P.rl>0){P.rl-=dt;if(P.rl<=0)P.mags[P.rlId]=WEAPONS[P.rlId].mag;}
  const aim=BOT&&BOT.ax!==undefined?{x:BOT.ax,y:BOT.ay,on:BOT.fire,tap:BOT.tap}:(N.aimP?{x:N.aimP.x,y:N.aimP.y,on:true}:null);
  if(aim){const sh=shoulder(P);let ax=Math.min(aim.x,sh.x-30);P.ang=Math.atan2(aim.y-sh.y,ax-sh.x);}
  else P.ang=Math.PI+(P.ang>Math.PI?0:0);
  if(aim&&aim.on&&P.cd<=0&&P.rl<=0&&P.sw<=0&&(w.auto||N.tapBuf>0||aim.tap)){
    if(P.mags[id]>0){shoot(P,id,P.ang,{});P.mags[id]--;P.cd=1/w.rate;N.tapBuf=0;if(BOT&&BOT.tap)BOT.tapDone=true;if(P.mags[id]<=0)startReload();}
    else startReload();
  }
  if(P.mags[id]<=0&&P.rl<=0)startReload();
  // crew AI
  for(const c of N.crew){
    if(!c.alive)continue;c.c.hurt-=dt;c.flash-=dt;c.fled=N.bar<6;if(c.fled)continue;
    const cw=WEAPONS[c.id];c.cd-=dt;
    if(c.rl>0){c.rl-=dt;if(c.rl<=0)c.mag=cw.mag;continue;}
    if(c.cd>0)continue;
    let tg=null,tx=-1e9;for(const z of N.zs){if(z.dead||z.x<20||z.x>bx)continue;if(z.x>tx&&bx+60-z.x<cw.rng){tx=z.x;tg=z;}}
    if(tg){const sh=shoulder(c);c.ang=Math.atan2(tg.y-30*tg.s-sh.y,tg.x-sh.x);shoot(c,c.id,c.ang,{spr:1.9,dmg:.9});c.mag--;c.cd=1/(cw.rate*.32)+rnd(.2,.7);if(c.mag<=0){c.rl=cw.rel*1.6;}}
  }
  // zombies
  for(const z of N.zs){
    if(z.dead)continue;const D=ZT[z.t];z.hit-=dt;
    if(z.stuck>0){z.stuck-=dt;continue;}
    z.ph+=dt*(2+z.sp*.11);
    const stop=bx-24-z.off*(z.t==='fat'?.5:1);
    if(z.x<stop){z.x+=z.sp*dt;}
    else{z.x=Math.min(z.x,stop+2);z.atkT-=dt;
      if(z.atkT<=0){z.atkT=D.atk*rnd(.9,1.15);N.bar-=D.dmg;sfx('bar');N.fx.push({k:'p',x:bx-18,y:z.y-30*z.s,vx:rnd(-40,30),vy:rnd(-80,-10),life:.4,col:'#a07a4a'});
        if(z.weap&&Math.random()<.17){const live=N.crew.filter(c=>c.alive);if(live.length){const v=pick(live);v.alive=false;sfx('scream');N.fx.push({k:'blood',x:v.x,y:v.y,life:1});N.fx.push({k:'txt',x:v.x,y:v.y-70,s:v.c.n+' is down!',life:1.4,max:1.4});}}}}
    for(const t of N.traps){if(t.used)continue;if(t.k==='bear'&&Math.abs(z.x-t.x)<14&&Math.abs(z.y-t.y)<16){t.used=true;z.stuck=5.5;hurtZ(z,40,false,z.x,z.y-10,0,-1);sfx('trap');}
      else if(t.k==='mine'&&Math.abs(z.x-t.x)<14&&Math.abs(z.y-t.y)<18){t.used=true;explode(t.x,t.y-4,78,230);}}
  }
  for(const t of N.traps){if(t.chain>0){t.chain-=dt;if(t.chain<=0){t.chain=0;explode(t.x,t.y-13*SY(t.y),88,260);}}}
  N.zs=N.zs.filter(z=>!z.dead);
  // fx
  for(const f of N.fx){if(f.k==='p'){f.vy+=520*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.y>LANE_B+20){f.y=LANE_B+20;f.vy=0;f.vx*=.5;}f.life-=dt;}else if(f.k==='blood'){f.life-=dt*.02;}else f.life-=dt;}
  N.fx=N.fx.filter(f=>f.life>0);let bl=0;for(let i=N.fx.length-1;i>=0;i--)if(N.fx[i].k==='blood'&&++bl>60)N.fx.splice(i,1);
  N.shake=Math.max(0,N.shake-dt*18);
  if(N.bar<=0&&!N.over){N.bar=0;N.over=1.1;N.shake=10;sfx('bad');}
  if(N.over){N.over-=dt;if(N.over<=0){gameOver('overrun');return;}}
  if(!N.sched.length&&N.spawned>=N.total&&!N.zs.length)endNight();
}
function endNight(){
  const t=G.town;G.bar=Math.ceil(N.bar);G.kills+=N.kills;
  const lost=N.crew.filter(c=>!c.alive).map(c=>c.c.n),keep=[],load={};
  N.crew.forEach(c=>{if(c.alive){load[keep.length]=G.load.crew[c.i]||null;keep.push(G.crew[c.i]);}});
  G.crew=keep;G.load.crew=load;G.lost+=lost.length;
  for(const tr of N.traps)if(tr.used){G.traps[tr.k]=Math.max(0,G.traps[tr.k]-1);const ix=G.placed.indexOf(tr.src);if(ix>=0)G.placed.splice(ix,1);}
  t.nights++;G.nightsWon++;
  const lines=['Zombies put to rest: '+N.kills+'  ·  headshots: '+N.heads];
  if(lost.length)lines.push('Lost: '+lost.join(', ')+'.');
  lines.push('Barricade: '+G.bar+' / '+t.barMax+(G.bar<t.barMax*.5?'  (needs work)':''));
  const nn=t.nights;
  if(t.final){M.wins++;M.best=99;G.alive=false;hasSave=false;setState('win');sfx('dawn');try{localStorage.setItem(SAVE_KEY,JSON.stringify({M,run:null}));}catch(e){}N=null;return;}
  G.day++;G.hours=DAY_HOURS;N=null;
  if(G.day>DAYS_LIMIT){gameOver('late');return;}
  lines.push('Day '+G.day+' of '+DAYS_LIMIT+'.');
  G.dawn={n:nn,lines};setState('dawn');sfx('dawn');persist();
}

/* ---------- night rendering ---------- */
function renderNight(tm){
  btns=[];const bx=NB_X(),P=N.P;
  ctx.save();if(N.shake>0)ctx.translate(rnd(-N.shake,N.shake)*.5,rnd(-N.shake,N.shake)*.5);
  drawNightBG(tm);
  for(const f of N.fx)if(f.k==='blood'){ctx.fillStyle='rgba(110,22,18,'+(.5*f.life+.15)+')';ctx.beginPath();ctx.ellipse(f.x,f.y,15,4,0,0,7);ctx.fill();}
  for(const t of N.traps)if(!t.used||t.k==='bear')drawTrap(t.k,t.x,t.y,SY(t.y),!t.used);
  const zs=N.zs.slice().sort((a,b)=>a.y-b.y);
  for(const z of zs)drawZombie(z,tm);
  drawBarricade(bx,214,362,N.bar/N.barMax,1);
  const us=[{y:P.y,f:()=>{const id=curId();drawSurvivor(P.x,P.y,P.s,P.u,P.ang,id,tm);}}];
  for(const c of N.crew)if(c.alive)us.push({y:c.y,f:()=>drawSurvivor(c.x,c.y,c.s,c.c,c.ang,c.id,tm)});
  us.sort((a,b)=>a.y-b.y).forEach(u=>u.f());
  for(const f of N.fx){
    if(f.k==='tr'){ctx.strokeStyle='rgba('+(f.col||'255,236,170')+','+(f.life/f.max)+')';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(f.x1,f.y1);ctx.lineTo(f.x2,f.y2);ctx.stroke();}
    else if(f.k==='fl'){const g=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,f.r*2.2);g.addColorStop(0,'rgba(255,240,170,'+(f.life/f.max)+')');g.addColorStop(1,'rgba(255,150,40,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(f.x,f.y,f.r*2.2,0,7);ctx.fill();}
    else if(f.k==='p'){ctx.fillStyle=f.col;ctx.fillRect(f.x,f.y,f.sq?3:2.4,f.sq?2:2.4);}
    else if(f.k==='boom'){const a=1-f.life/f.max,g=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,f.r*(.4+a*.8));g.addColorStop(0,'rgba(255,240,180,'+(1-a)+')');g.addColorStop(.5,'rgba(255,130,40,'+(.8*(1-a))+')');g.addColorStop(1,'rgba(60,30,20,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(f.x,f.y,f.r*(.4+a*.8),0,7);ctx.fill();}
    else if(f.k==='txt'){TS(f.s,f.x,f.y-(1-f.life/f.max)*22,13,C.amber,'center');}
  }
  ctx.restore();
  // vignette
  const vg=ctx.createRadialGradient(VW/2,VH*.6,VH*.35,VW/2,VH*.6,VW*.65);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,8,.5)');ctx.fillStyle=vg;ctx.fillRect(0,0,VW,VH);
  if(N.bar<N.barMax*.25){ctx.fillStyle='rgba(170,20,10,'+(.1+.08*Math.sin(tm*8))+')';ctx.fillRect(0,0,VW,VH);}
  // reticle
  if(N.aimP){const p=N.aimP;ctx.strokeStyle='rgba(255,230,160,.85)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,15,0,7);ctx.moveTo(p.x-23,p.y);ctx.lineTo(p.x-7,p.y);ctx.moveTo(p.x+7,p.y);ctx.lineTo(p.x+23,p.y);ctx.moveTo(p.x,p.y-23);ctx.lineTo(p.x,p.y-7);ctx.moveTo(p.x,p.y+7);ctx.lineTo(p.x,p.y+23);ctx.stroke();}
  renderNightHUD(tm);
}
function renderNightHUD(tm){
  const t=G.town,P=N.P,top=10;
  rr(PADL,top,200,38,10);ctx.fillStyle='rgba(10,13,16,.7)';ctx.fill();
  T('BARRICADE',PADL+10,top+11,10.5,C.dim,'left','normal');T(Math.ceil(N.bar)+' / '+N.barMax,PADL+190,top+11,11,N.bar<N.barMax*.3?C.red:C.txt,'right');
  bar(PADL+10,top+21,180,9,N.bar/N.barMax,N.bar/N.barMax>.35?'#c79a55':C.red);
  const left=N.total-N.kills;rr(PADL+208,top,112,38,10);ctx.fillStyle='rgba(10,13,16,.7)';ctx.fill();T('ZOMBIES LEFT',PADL+264,top+11,10.5,C.dim,'center','normal');T(String(Math.max(0,left)),PADL+264,top+26,18,C.txt,'center');
  T('NIGHT '+(t.nights+1)+(t.final?' · LAST STAND':'')+' · '+t.n,VW/2+40,22,13,'rgba(239,232,212,.7)','center');
  const pc={x:VW-PADR-18,y:28,r:18};ctx.beginPath();ctx.arc(pc.x,pc.y,pc.r,0,7);ctx.fillStyle='rgba(10,13,16,.75)';ctx.fill();ctx.fillStyle=C.txt;ctx.fillRect(pc.x-5,pc.y-6,3.6,12);ctx.fillRect(pc.x+1.4,pc.y-6,3.6,12);
  btns.push({x:pc.x-24,y:pc.y-24,w:48,h:48,fn:()=>{N.paused=true;}});
  // weapon slots
  const sw=148;P.slots.forEach((id,i)=>{const x=PADL+i*(sw+8),y=VH-58,w=WEAPONS[id],act=i===N.slot;
    rr(x,y,sw,48,10);ctx.fillStyle=act?'rgba(58,40,24,.92)':'rgba(10,13,16,.75)';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=act?C.amber:'#3b464d';ctx.stroke();
    T(w.n,x+10,y+14,13,act?C.amber:C.txt);
    const mg=P.mags[id],rel=act&&P.rl>0;
    if(w.mag<=12&&!w.aoe){for(let k=0;k<w.mag;k++){ctx.fillStyle=k<mg?(act?C.amber:'#9aa2a8'):'#2c353b';ctx.fillRect(x+10+k*11,y+27,8,14);}}
    else T(rel?'reloading...':mg+' / '+w.mag,x+10,y+34,14,C.txt);
    if(rel&&w.mag<=12)T('reload',x+sw-10,y+34,11,C.dim,'right','normal');
    T(w.auto?'AUTO':'TAP',x+sw-10,y+14,10,C.dim,'right','normal');
    btns.push({x,y,w:sw,h:48,fn:()=>selectSlot(i)});});
  const rc={x:VW-PADR-34,y:VH-40,r:30},id=curId(),need=P.mags[id]<WEAPONS[id].mag;
  ctx.globalAlpha=need?1:.45;ctx.beginPath();ctx.arc(rc.x,rc.y,rc.r,0,7);ctx.fillStyle=P.rl>0?'rgba(58,40,24,.95)':'rgba(10,13,16,.8)';ctx.fill();ctx.lineWidth=2.5;ctx.strokeStyle=C.amber;ctx.stroke();
  if(P.rl>0){ctx.beginPath();ctx.arc(rc.x,rc.y,rc.r-5,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-P.rl/WEAPONS[P.rlId].rel));ctx.strokeStyle=C.txt;ctx.lineWidth=4;ctx.stroke();}
  T('R',rc.x,rc.y+1,22,C.txt,'center');ctx.globalAlpha=1;btns.push({x:rc.x-34,y:rc.y-34,w:68,h:68,fn:startReload});
  if(N.banner>0){const a=clamp(N.banner/.6,0,1);ctx.fillStyle='rgba(0,0,0,'+(.55*a)+')';ctx.fillRect(0,VH*.28,VW,96);ctx.globalAlpha=a;
    TS(t.final?'THE LAST STAND':'NIGHT '+(t.nights+1),VW/2,VH*.28+36,38,C.amber,'center');
    T(t.final?'Hold the docks until the boats are loaded.':N.total+' dead are coming. Hold the barricade.',VW/2,VH*.28+72,16,C.txt,'center','normal');ctx.globalAlpha=1;}
  if(N.over>0)TS('THE BARRICADE HAS FALLEN',VW/2,VH*.45,34,C.red,'center');
  if(N.paused){const m=modalCard(300,190);TS('PAUSED',m.x+150,m.y+36,28,C.txt,'center');
    btn(m.x+40,m.y+70,220,44,'Resume',()=>{N.paused=false;},{sz:17});
    btn(m.x+40,m.y+124,220,44,'Quit to menu',()=>{N=null;setState('menu');persist();},{sz:15,tc:C.red});}
}
