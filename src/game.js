'use strict';
const VERSION='0.1';
const SAVE_KEY='deadhours_v1';
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
let VW=390,VH=800,SC=1,OX=0,DPR=1,SAT=0,SAB=0;
function resize(){
  const W=window.innerWidth,H=window.innerHeight;DPR=Math.min(window.devicePixelRatio||1,3);
  SC=Math.min(W/390,H/680);VW=Math.min(W/SC,430);OX=(W/SC-VW)/2;
  cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);VH=H/SC;
  try{const cs=getComputedStyle(document.getElementById('sa'));SAT=(parseFloat(cs.paddingTop)||0)/SC;SAB=(parseFloat(cs.paddingBottom)||0)/SC;}catch(e){}
}
window.addEventListener('resize',resize);resize();

/* ---------- helpers ---------- */
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),clamp=(v,a,b)=>v<a?a:v>b?b:v,pick=a=>a[Math.floor(Math.random()*a.length)];
const FONT='"Avenir Next Condensed","DIN Condensed","Arial Narrow","Roboto Condensed",Impact,sans-serif';
const C={bg:'#0d1013',panel:'#1a2024',panel2:'#232b30',line:'#3b464d',amber:'#e0a030',red:'#c9472f',green:'#7fae5a',txt:'#e8e2d0',dim:'#8b9399'};
function T(s,x,y,sz,col,al,wt){ctx.font=(wt||'bold')+' '+sz+'px '+FONT;ctx.textAlign=al||'left';ctx.textBaseline='middle';ctx.fillStyle=col||C.txt;ctx.fillText(s,x,y);}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function bar(x,y,w,h,f,col,bg){rr(x,y,w,h,h/2);ctx.fillStyle=bg||'#0a0c0e';ctx.fill();if(f>0){rr(x,y,Math.max(h,w*clamp(f,0,1)),h,h/2);ctx.fillStyle=col;ctx.fill();}}
let btns=[];
function btn(x,y,w,h,label,fn,o){o=o||{};btns.push({x,y,w,h,fn,dis:o.dis});
  rr(x,y,w,h,9);ctx.fillStyle=o.dis?'#14181b':(o.col||C.panel2);ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle=o.dis?'#22292d':(o.line||C.line);ctx.stroke();
  T(label,x+w/2,y+h/2+(o.sub?-7:1),o.sz||17,o.dis?'#58626a':(o.tc||C.txt),'center');
  if(o.sub)T(o.sub,x+w/2,y+h/2+11,12,o.dis?'#47515a':C.dim,'center','normal');}

/* ---------- audio ---------- */
let AC=null,NB=null;
function audioInit(){if(AC||(typeof M!=='undefined'&&M.mute))return;try{AC=new(window.AudioContext||window.webkitAudioContext)();const n=AC.sampleRate*0.4,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;NB=b;}catch(e){AC=null;}}
function tone(f,d,type,vol,slide){if(!AC||M.mute)return;try{const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f*slide),t+d);g.gain.setValueAtTime(vol||.06,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d);}catch(e){}}
function noise(d,vol,freq){if(!AC||M.mute||!NB)return;try{const t=AC.currentTime,s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter();s.buffer=NB;f.type='lowpass';f.frequency.value=freq||2000;g.gain.setValueAtTime(vol||.1,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(AC.destination);s.start(t);s.stop(t+d);}catch(e){}}
let lastSfx={};
function sfx(k){const now=performance.now();if(lastSfx[k]&&now-lastSfx[k]<(k==='hit'?60:30))return;lastSfx[k]=now;
  switch(k){
    case'pistol':noise(.12,.12,3000);tone(180,.1,'square',.05,.4);break;
    case'smg':noise(.07,.08,3500);tone(220,.05,'square',.03,.5);break;
    case'shotgun':noise(.28,.2,1800);tone(90,.2,'sawtooth',.08,.4);break;
    case'rifle':noise(.22,.16,4000);tone(140,.18,'sawtooth',.06,.35);break;
    case'hit':tone(110,.05,'triangle',.05,.6);break;
    case'kill':tone(90,.14,'sawtooth',.06,.4);break;
    case'reload':tone(500,.04,'square',.03);setTimeout(()=>tone(380,.05,'square',.03),120);break;
    case'bat':noise(.08,.1,900);break;
    case'bar':noise(.1,.06,500);break;
    case'hurt':tone(140,.18,'sawtooth',.08,.5);break;
    case'tap':tone(620,.04,'square',.035);break;
    case'door':noise(.25,.07,700);break;
    case'find':tone(520,.08,'triangle',.06);setTimeout(()=>tone(780,.1,'triangle',.06),70);break;
    case'night':tone(110,.9,'sawtooth',.07,.6);break;
    case'dawn':tone(330,.25,'triangle',.07);setTimeout(()=>tone(440,.25,'triangle',.07),200);setTimeout(()=>tone(660,.4,'triangle',.07),400);break;
    case'bad':tone(160,.3,'sawtooth',.07,.5);break;
  }}

/* ---------- data ---------- */
const WEAP={
  pistol:{n:'Pistol',ammo:'p',mag:12,dmg:30,rate:3,range:320,pel:1,spread:.04,reload:1.1,pierce:1,snd:'pistol'},
  shotgun:{n:'Shotgun',ammo:'s',mag:6,dmg:14,rate:1.1,range:200,pel:8,spread:.2,reload:2.4,pierce:1,snd:'shotgun'},
  smg:{n:'SMG',ammo:'p',mag:30,dmg:13,rate:11,range:270,pel:1,spread:.09,reload:1.7,pierce:1,snd:'smg'},
  rifle:{n:'Rifle',ammo:'r',mag:8,dmg:80,rate:1.4,range:560,pel:1,spread:.008,reload:2.1,pierce:3,snd:'rifle'},
};
const AMMO_N={p:'9mm',s:'Shells',r:'Rifle'};
const ZT={
  walker:{hp:50,sp:34,dmg:8,r:11,col:'#6d8a5c'},
  runner:{hp:34,sp:70,dmg:7,r:10,col:'#a39a4f'},
  brute:{hp:320,sp:22,dmg:30,r:18,col:'#8a5252'},
};
const LOC=[
  {n:'Suburban Houses',risk:.2,loot:{food:3,wood:2,p:3,med:1,surv:.5,wp:.12}},
  {n:'Corner Store',risk:.25,loot:{food:6,p:2,med:1,wood:.5}},
  {n:'Hardware Store',risk:.3,loot:{wood:6,p:1,s:1,med:.4}},
  {n:'Gas Station',risk:.3,loot:{food:3,wood:2,p:2,s:1}},
  {n:'Church',risk:.15,loot:{food:2,med:2,surv:.8,wood:1}},
  {n:'Hospital',risk:.5,loot:{med:6,food:1,p:1}},
  {n:'Gun Shop',risk:.45,loot:{p:4,s:4,r:3,wp:.7}},
  {n:'Police Station',risk:.55,loot:{p:4,s:3,r:2,wp:.8,med:1}},
];
const NAMES=['Sam','Mara','Dex','Ines','Jonah','Tess','Rook','Pia','Cole','Wren'];
const JACKET=['#3f77a8','#a85f3f','#5f9150','#8a5aa8'];
const HOUR0=6,HOUR1=18,FINAL_DAY=10;
function barMax(){return 250+120*G.barLvl;}
function fmtHour(h){return (h<10?'0':'')+h+':00';}

/* ---------- state ---------- */
let M={best:0,mute:false,runs:0};
let G=null,N=null,state='menu',stateT=0,hasSave=false,BOT=null;
function newRun(){return {day:1,hour:HOUR0,food:5,wood:8,ammo:{p:60,s:0,r:0},med:1,
  surv:[{n:'You',hp:100,max:100},{n:'Sam',hp:100,max:100}],owned:['pistol'],slots:['pistol',null],barLvl:0,
  stock:LOC.map(()=>1),log:['Day 1. The streets are quiet. For now.'],kills:0,busy:null,dawn:null};}
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify({M,run:(G&&state!=='over'&&state!=='win')?Object.assign({},G,{busy:null}):null}));}catch(e){}}
function loadSave(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(s){Object.assign(M,s.M||{});if(s.run&&s.run.day&&s.run.surv&&s.run.surv.length){G=Object.assign(newRun(),s.run);hasSave=true;}}}catch(e){}}
function setState(s){state=s;stateT=0;ptrs.forEach(p=>{p.role=null;});}
function newGame(){G=newRun();M.runs++;setState('day');persist();}
function gameOver(){M.best=Math.max(M.best,G.day);setState('over');sfx('bad');persist();}

/* ---------- day logic ---------- */
function alive(){return G.surv.filter(s=>s.hp>0);}
function addLog(s){G.log.push(s);while(G.log.length>5)G.log.shift();}
function wpick(o){let t=0;for(const k in o)t+=o[k];let r=Math.random()*t;for(const k in o){r-=o[k];if(r<=0)return k;}return Object.keys(o)[0];}
function startSearch(i){if(G.busy||G.hour>=HOUR1)return;G.busy={t:0,dur:.75,i};sfx('door');}
function finishSearch(){
  const i=G.busy.i,L=LOC[i];G.busy=null;const who=pick(alive());
  const st=G.stock[i],mult=.45+.55*st,rolls=1+(st>.6?1:0)+(Math.random()<.4?1:0),got={};
  for(let r=0;r<rolls;r++){let k=wpick(L.loot);
    if(k==='surv'){if(G.surv.length<3){const nm=pick(NAMES.filter(n=>!G.surv.some(s=>s.n===n)));G.surv.push({n:nm,hp:70,max:100});addLog('Found a survivor: '+nm+' joins you.');sfx('find');continue;}k='food';}
    if(k==='wp'){const miss=['shotgun','smg','rifle'].filter(w=>!G.owned.includes(w));if(miss.length){const w=pick(miss);G.owned.push(w);if(!G.slots[1])G.slots[1]=w;addLog('Found a '+WEAP[w].n+'!');sfx('find');continue;}k='p';}
    if(k==='s'&&!G.owned.includes('shotgun')&&Math.random()<.85)k='p';
    if(k==='r'&&!G.owned.includes('rifle')&&Math.random()<.85)k='p';
    const base={food:[1,3],wood:[2,5],p:[12,26],s:[5,10],r:[5,10],med:[1,1]}[k];
    const a=Math.max(1,Math.round(ri(base[0],base[1])*mult));got[k]=(got[k]||0)+a;}
  const gk={food:'food',wood:'wood',p:'9mm',s:'shells',r:'rifle',med:'meds'};
  for(const k in got){if(k==='food')G.food+=got[k];else if(k==='wood')G.wood+=got[k];else if(k==='med')G.med+=got[k];else G.ammo[k]+=got[k];}
  const parts=Object.keys(got).map(k=>'+'+got[k]+' '+gk[k]);
  G.stock[i]=Math.max(.12,st-.24);G.hour+=1;
  addLog(L.n+': '+(parts.length?parts.join(', '):'nothing useful.'));
  const hf=(G.hour-HOUR0)/12;
  if(Math.random()<L.risk*(.75+.6*hf)){
    const k=1+Math.floor(Math.random()*(1+G.day/2.5)),use=k*3;let dmg;
    if(G.ammo.p>=use){G.ammo.p-=use;dmg=k*rnd(2,7);addLog('Ambush! '+k+' zombie'+(k>1?'s':'')+'. Spent '+use+' rounds.');}
    else{G.ammo.p=0;dmg=k*rnd(8,16);addLog('Ambush! '+k+' zombie'+(k>1?'s':'')+', no ammo to spare.');}
    who.hp-=dmg;sfx('hurt');
    if(who.hp<=0){addLog(who.n+' did not come back.');G.surv=G.surv.filter(s=>s.hp>0);if(!G.surv.length){gameOver();return;}}
    else addLog(who.n+' took '+Math.round(dmg)+' damage.');
  }else if(Object.keys(got).length)sfx('find');
}
function doRest(){if(G.hour>=HOUR1||G.busy)return;G.hour+=1;G.surv.forEach(s=>{s.hp=Math.min(s.max,s.hp+8);});addLog('You rest and bandage up. +8 HP.');sfx('tap');}
function fortCost(){return 8+4*G.barLvl;}
function doFortify(){if(G.hour>=HOUR1||G.busy||G.barLvl>=5||G.wood<fortCost())return;G.wood-=fortCost();G.barLvl++;G.hour+=1;addLog('Barricade reinforced to level '+G.barLvl+'.');sfx('bar');}
function healSurv(s){if(G.med<1||s.hp>=s.max)return;G.med--;s.hp=Math.min(s.max,s.hp+50);sfx('find');persist();}
function cycleSlot(i){const opts=(i===1?[null]:[]).concat(G.owned).filter(w=>w===null||w!==G.slots[1-i]);let ix=opts.indexOf(G.slots[i]);G.slots[i]=opts[(ix+1)%opts.length];if(!G.slots[0])G.slots[0]=G.slots[1]||'pistol';sfx('tap');persist();}

/* ---------- night ---------- */
function startNight(){
  let total=Math.round(6+G.day*3.5+G.day*G.day*.2);if(G.day>=FINAL_DAY)total=Math.round(total*1.15);const bm=barMax();
  N={t:0,banner:2.4,total,spawned:0,spawnT:1.2,kills:0,zs:[],fx:[],bar:bm,barMax:bm,barY:Math.round(VH*.55),units:[],mags:{},slot:0,shake:0,aimP:null,fix:false,reloadBtn:0,
     startFood:G.food,startAmmo:Object.assign({},G.ammo),lost:[],paused:false,fixAcc:0};
  const al=alive();
  al.forEach((s,i)=>N.units.push({s,i,x:i===0?VW/2:(i===1?VW*.16:VW*.84),y:N.barY+(i===0?44:30),ang:-Math.PI/2,cd:0,rl:0,hurt:0,ai:i>0,flash:0,melee:0,face:0}));
  G.slots.forEach(w=>{if(w){N.mags[w]=0;reloadNow(w);}});
  N.mags.pistol=N.mags.pistol||0;
  setState('night');sfx('night');
}
function reloadNow(w){const d=WEAP[w],take=Math.min(d.mag-(N.mags[w]||0),G.ammo[d.ammo]);N.mags[w]=(N.mags[w]||0)+take;G.ammo[d.ammo]-=take;}
function curW(){return G.slots[N.slot]||G.slots[0]||'pistol';}
function lead(){return N.units[0];}
function startReload(){const u=lead();if(!u||u.ai)return;const w=curW(),d=WEAP[w];if(u.rl>0||(N.mags[w]||0)>=d.mag||G.ammo[d.ammo]<1)return;u.rl=d.reload;u.rlw=w;sfx('reload');}
function swapWeapon(){const u=lead();if(!u)return;const o=1-N.slot;if(!G.slots[o])return;N.slot=o;u.rl=0;u.cd=.25;sfx('tap');}
function spawnZ(){
  const d=G.day,r=Math.random();let t='walker';
  if(d>=5&&r<.06+Math.min(.1,d*.008))t='brute';else if(d>=2&&r<.3+Math.min(.25,d*.02))t='runner';
  const T0=ZT[t],hp=T0.hp*(1+d*.03);
  N.zs.push({t,x:rnd(18,VW-18),y:-22,hp,max:hp,sp:T0.sp*rnd(.85,1.15),dmg:T0.dmg*(1+d*.04),r:T0.r,col:T0.col,ang:Math.PI/2,hit:0,atk:false,ph:Math.random()*6,dead:false});
  N.spawned++;
}
function hitZ(z,d){if(z.dead)return;z.hp-=d;z.hit=.08;N.fx.push({k:'blood',x:z.x+rnd(-4,4),y:z.y+rnd(-4,4),r:rnd(2,4),life:1,keep:true});sfx('hit');
  if(z.hp<=0){z.dead=true;N.kills++;G.kills++;for(let i=0;i<5;i++)N.fx.push({k:'blood',x:z.x+rnd(-9,9),y:z.y+rnd(-9,9),r:rnd(3,7),life:1,keep:true});sfx('kill');}}
function nearestZ(u,range){let b=null,bd=range;for(const z of N.zs){if(z.dead)continue;const d=Math.hypot(z.x-u.x,z.y-u.y);if(d<bd){bd=d;b=z;}}return b;}
function fire(u,wid,tgt){
  const w=WEAP[wid],base=Math.atan2(tgt.y-u.y,tgt.x-u.x);u.ang=base;
  const mx=u.x+Math.cos(base)*17,my=u.y+Math.sin(base)*17;
  for(let p=0;p<w.pel;p++){const a=base+rnd(-w.spread,w.spread),dx=Math.cos(a),dy=Math.sin(a),hits=[];
    for(const z of N.zs){if(z.dead)continue;const rx=z.x-u.x,ry=z.y-u.y,t=rx*dx+ry*dy;if(t<0||t>w.range)continue;if(Math.abs(rx*dy-ry*dx)<z.r+2)hits.push({z,t});}
    hits.sort((a,b)=>a.t-b.t);let end=w.range,dm=w.dmg;
    for(let k=0;k<Math.min(w.pierce,hits.length);k++){hitZ(hits[k].z,dm);end=hits[k].t;dm*=.6;}
    N.fx.push({k:'tr',x1:mx,y1:my,x2:u.x+dx*end,y2:u.y+dy*end,life:.07,max:.07});}
  N.fx.push({k:'fl',x:mx,y:my,life:.06,max:.06});u.flash=.06;sfx(w.snd);
  if(wid==='shotgun')N.shake=Math.max(N.shake,3);
}
function hurtUnit(u,d){u.s.hp-=d;u.hurt=.15;N.shake=Math.max(N.shake,2);sfx('hurt');}
function updateNight(dt){
  if(N.paused)return;
  if(N.banner>0){N.banner-=dt;return;}
  N.t+=dt;
  // spawning
  if(N.spawned<N.total){N.spawnT-=dt;while(N.spawnT<=0&&N.spawned<N.total){spawnZ();N.spawnT+=(62/N.total)*rnd(.3,1.7);}}
  const us=N.units;
  // lead control
  const fixing=BOT?BOT.fix:N.fix;
  // units shoot
  for(const u of us){
    u.cd-=dt;u.hurt-=dt;u.flash-=dt;u.melee-=dt;
    if(u.ai){
      const t=nearestZ(u,165);if(t){u.ang=Math.atan2(t.y-u.y,t.x-u.x);if(u.cd<=0&&G.ammo.p>6){G.ammo.p--;u.cd=1/1.0;fire(u,'pistol',t);}}
      continue;}
    const wid=curW(),w=WEAP[wid];
    if(u.rl>0){u.rl-=dt;if(u.rl<=0){const take=Math.min(w.mag-(N.mags[wid]||0),G.ammo[w.ammo]);N.mags[wid]=(N.mags[wid]||0)+take;G.ammo[w.ammo]-=take;}}
    const aim=BOT&&BOT.ax!==undefined?{x:BOT.ax,y:BOT.ay,on:BOT.fire}:(N.aimP?{x:N.aimP.x,y:N.aimP.y,on:true}:null);
    if(aim){
      let tx=aim.x,ty=Math.min(aim.y,u.y-12);const sn=nearestZ({x:tx,y:ty},34);if(sn){tx=sn.x;ty=sn.y;}
      u.ang=Math.atan2(ty-u.y,tx-u.x);
      if(aim.on){
        if((N.mags[wid]||0)>0){if(u.rl<=0&&u.cd<=0){fire(u,wid,{x:tx,y:ty});N.mags[wid]--;u.cd=1/w.rate;if(N.mags[wid]<=0&&G.ammo[w.ammo]>0)startReload();}}
        else if(G.ammo[w.ammo]>0)startReload();
        else if(G.slots[1-N.slot]&&(N.mags[G.slots[1-N.slot]]||0)>0)swapWeapon();
        else if(u.melee<=0){const m=nearestZ(u,58);if(m){u.melee=.6;hitZ(m,26);u.ang=Math.atan2(m.y-u.y,m.x-u.x);sfx('bat');N.fx.push({k:'fl',x:u.x+Math.cos(u.ang)*24,y:u.y+Math.sin(u.ang)*24,life:.08,max:.08});}}
      }
    }
  }
  // repair
  if(fixing&&G.wood>0&&N.bar<N.barMax){const add=Math.min(26*dt,N.barMax-N.bar);N.bar+=add;N.fixAcc+=add;if(N.fixAcc>=20){N.fixAcc-=20;G.wood--;}if(Math.random()<.2)sfx('bar');}
  // zombies
  const zs=N.zs;
  for(const z of zs){
    if(z.dead)continue;z.hit-=dt;z.ph+=dt*(z.t==='runner'?9:4);
    if(N.bar>0&&z.y<N.barY+2){
      const nu=us.length?us.reduce((b,u)=>Math.abs(u.x-z.x)<Math.abs(b.x-z.x)?u:b):null;
      if(z.y<N.barY-z.r){z.y+=z.sp*dt;if(nu)z.x+=clamp(nu.x-z.x,-1,1)*z.sp*.25*dt;z.ang=Math.PI/2;z.atk=false;}
      if(z.y>=N.barY-z.r){z.y=N.barY-z.r;z.atk=true;N.bar-=z.dmg*.55*dt;if(Math.random()<.04)sfx('bar');if(N.bar<=0){N.bar=0;N.shake=6;sfx('bad');}}
    }else{
      z.atk=false;let b=null,bd=1e9;for(const u of us){const d=Math.hypot(u.x-z.x,u.y-z.y);if(d<bd){bd=d;b=u;}}
      if(b){const dx=b.x-z.x,dy=b.y-z.y;z.ang=Math.atan2(dy,dx);if(bd>z.r+10){z.x+=dx/bd*z.sp*dt;z.y+=dy/bd*z.sp*dt;}else hurtUnit(b,z.dmg*.9*dt);}
    }
  }
  // soft separation
  for(let i=0;i<zs.length;i++){const a=zs[i];if(a.dead)continue;for(let j=i+1;j<zs.length;j++){const b=zs[j];if(b.dead)continue;const dx=b.x-a.x,dy=b.y-a.y,m=a.r+b.r-4;if(Math.abs(dx)<m&&Math.abs(dy)<m){const d=Math.hypot(dx,dy)||.01;if(d<m){const p=(m-d)*.5;a.x-=dx/d*p*.4;b.x+=dx/d*p*.4;a.x=clamp(a.x,10,VW-10);b.x=clamp(b.x,10,VW-10);}}}}
  N.zs=zs.filter(z=>!z.dead);
  // fx
  for(const f of N.fx){if(!f.keep)f.life-=dt;else if(f.life>0)f.life-=dt*.04;}
  N.fx=N.fx.filter(f=>f.life>0);let keeps=0;for(let i=N.fx.length-1;i>=0;i--)if(N.fx[i].keep&&++keeps>140)N.fx.splice(i,1);
  N.shake=Math.max(0,N.shake-dt*14);
  // deaths
  const dead=us.filter(u=>u.s.hp<=0);
  if(dead.length){for(const u of dead){N.lost.push(u.s.n);N.fx.push({k:'blood',x:u.x,y:u.y,r:12,life:1,keep:true});}
    N.units=us.filter(u=>u.s.hp>0);G.surv=G.surv.filter(s=>s.hp>0);
    if(!N.units.length){gameOver();return;}
    if(N.units[0].ai){N.units[0].ai=false;N.slot=0;}}
  // dawn
  if(N.spawned>=N.total&&N.zs.length===0)endNight();
}
function endNight(){
  // return loaded rounds to the pool
  for(const w in N.mags){G.ammo[WEAP[w].ammo]+=N.mags[w];}
  const al=G.surv,need=al.length,lines=[];
  lines.push('Killed '+N.kills+' zombies.');
  if(N.lost.length)lines.push('Lost: '+N.lost.join(', ')+'.');
  if(G.food>=need){G.food-=need;al.forEach(s=>{s.hp=Math.min(s.max,s.hp+12);});lines.push('Everyone ate ('+need+' food). +12 HP.');}
  else{const fed=G.food;G.food=0;lines.push('Not enough food! '+(need-fed)+' went hungry.');al.forEach((s,i)=>{if(i>=fed)s.hp=Math.max(5,s.hp-30);});}
  lines.push('Barricade repaired.');
  if(G.day>=FINAL_DAY){M.wins=(M.wins||0)+1;M.best=FINAL_DAY;N=null;hasSave=false;setState('win');sfx('dawn');persist();return;}
  G.dawn={day:G.day,lines};G.day++;G.hour=HOUR0;G.stock=G.stock.map(s=>Math.min(1,s+.14));G.busy=null;
  M.best=Math.max(M.best,G.day);N=null;setState('dawn');sfx('dawn');persist();
}

/* ---------- input ---------- */
const ptrs=new Map();
function inCirc(p,c){return Math.hypot(p.x-c.x,p.y-c.y)<=c.r+6;}
function nightUI(){const by=VH-SAB-70;return{reload:{x:VW-52,y:by,r:34},swap:{x:VW-52-76,y:by+12,r:26},fix:{x:VW-52-76-62,y:by+12,r:26},pause:{x:VW-26,y:SAT+26,r:18}};}
function onDown(p){
  if(state==='night'&&N){
    const ui=nightUI();
    if(N.paused){hitBtn(p);return;}
    if(inCirc(p,ui.pause)){N.paused=true;return;}
    if(inCirc(p,ui.reload)){startReload();return;}
    if(inCirc(p,ui.swap)){swapWeapon();return;}
    if(inCirc(p,ui.fix)){p.role='fix';N.fix=true;return;}
    if(!N.aimP){N.aimP=p;p.role='aim';}
    return;}
  hitBtn(p);
}
function hitBtn(p){for(let i=btns.length-1;i>=0;i--){const b=btns[i];if(p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h){if(!b.dis){audioInit();b.fn();}return;}}}
function onUp(p){if(!N)return;if(p.role==='fix')N.fix=false;if(p.role==='aim')N.aimP=null;}
function ptr(e){return{x:e.clientX/SC-OX,y:e.clientY/SC};}
cv.addEventListener('pointerdown',e=>{e.preventDefault();audioInit();const q=ptr(e),p={id:e.pointerId,x:q.x,y:q.y,role:null};ptrs.set(e.pointerId,p);onDown(p);});
cv.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;const q=ptr(e);p.x=q.x;p.y=q.y;});
const upH=e=>{const p=ptrs.get(e.pointerId);if(!p)return;onUp(p);ptrs.delete(e.pointerId);};
cv.addEventListener('pointerup',upH);cv.addEventListener('pointercancel',upH);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='night'&&N)N.paused=true;if(document.hidden)persist();});

/* ---------- rendering: shared ---------- */
function bgGrad(t,b){const g=ctx.createLinearGradient(0,0,0,VH);g.addColorStop(0,t);g.addColorStop(1,b);ctx.fillStyle=g;ctx.fillRect(-OX,0,VW+OX*2,VH);}
const DEBRIS=[];for(let i=0;i<70;i++)DEBRIS.push({x:Math.random(),y:Math.random(),s:Math.random()*3+1,k:Math.random()});
const MENU_Z=[];for(let i=0;i<7;i++)MENU_Z.push({x:Math.random()*430,s:rnd(10,22),ph:Math.random()*6,sc:rnd(.8,1.5)});

function drawZombie(z,t){
  ctx.save();ctx.translate(z.x,z.y);
  ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(2,3,z.r,z.r*.7,0,0,7);ctx.fill();
  ctx.rotate(z.ang);const r=z.r,sw=Math.sin(z.ph)*r*.25;
  const col=z.hit>0?'#ffffff':z.col,dk=z.hit>0?'#ffffff':'#1c2418';
  // arms
  ctx.fillStyle=z.hit>0?'#fff':z.col;ctx.strokeStyle=dk;ctx.lineWidth=2;
  for(const s of[-1,1]){ctx.beginPath();ctx.arc(r*.85+(s>0?sw:-sw),s*r*.62,r*.3,0,7);ctx.fill();ctx.stroke();}
  // shoulders + head
  ctx.beginPath();ctx.ellipse(-r*.1,0,r*.58,r*.98,0,0,7);ctx.fillStyle=z.hit>0?'#fff':'#4b5a43';ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.arc(r*.12,0,r*.6,0,7);ctx.fillStyle=col;ctx.fill();ctx.stroke();
  if(z.hit<=0){ctx.fillStyle='#e04a3a';ctx.fillRect(r*.45,-r*.28,2,2);ctx.fillRect(r*.45,r*.18,2,2);}
  ctx.restore();
  if(z.hp<z.max){const w=z.r*2;bar(z.x-z.r,z.y-z.r-8,w,3,z.hp/z.max,'#d9534a');}
}
function drawUnit(u,isLead){
  ctx.save();ctx.translate(u.x,u.y);
  ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(2,3,12,9,0,0,7);ctx.fill();
  ctx.rotate(u.ang);const hurt=u.hurt>0;
  ctx.strokeStyle='#0a0c0e';ctx.lineWidth=2;
  // weapon
  const wid=u.ai?'pistol':curW(),len=wid==='rifle'?24:wid==='shotgun'?22:wid==='smg'?18:13;
  ctx.fillStyle='#2a2d30';ctx.fillRect(6,3,len,4);ctx.strokeRect(6,3,len,4);
  ctx.beginPath();ctx.ellipse(0,0,7,12,0,0,7);ctx.fillStyle=hurt?'#fff':JACKET[u.i%4];ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.arc(3,0,6.5,0,7);ctx.fillStyle=hurt?'#fff':'#d8b08c';ctx.fill();ctx.stroke();
  ctx.fillStyle='#2b2118';ctx.beginPath();ctx.arc(1,0,6.5,Math.PI*.5,Math.PI*1.5);ctx.fill();
  ctx.restore();
  if(isLead){ctx.beginPath();ctx.moveTo(u.x,u.y-24);ctx.lineTo(u.x-5,u.y-31);ctx.lineTo(u.x+5,u.y-31);ctx.closePath();ctx.fillStyle=C.amber;ctx.fill();}
  bar(u.x-13,u.y+14,26,3,u.s.hp/u.s.max,u.s.hp>35?C.green:C.red);
}

/* ---------- rendering: night ---------- */
function renderNight(){
  const by=N.barY;
  bgGrad('#121a1a','#0c1214');
  // road + ground detail
  ctx.fillStyle='#161d20';ctx.fillRect(0,0,VW,by);
  ctx.fillStyle='#2a3235';for(let y=-20;y<by;y+=60)ctx.fillRect(VW/2-3,y+((N.t*8)%60)*0,6,28);
  for(const d of DEBRIS){ctx.fillStyle='rgba(60,70,64,'+(.25+d.k*.3)+')';ctx.fillRect(d.x*VW,d.y*VH,d.s,d.s);}
  ctx.fillStyle='#10161a';ctx.fillRect(0,by,VW,VH-by);
  ctx.fillStyle='#161d20';ctx.fillRect(0,by+10,VW,6);
  ctx.save();if(N.shake>0)ctx.translate(rnd(-N.shake,N.shake),rnd(-N.shake,N.shake));
  for(const f of N.fx)if(f.k==='blood'){ctx.fillStyle='rgba(120,24,20,'+(.45*clamp(f.life,0,1)+.15)+')';ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,7);ctx.fill();}
  // barricade
  const nb=11,sgw=VW/nb,frac=N.bar/N.barMax;
  for(let i=0;i<nb;i++){const vis=((i*7)%nb)/nb<frac||frac>.98;if(N.bar<=0||!vis)continue;
    const x=i*sgw;ctx.fillStyle=frac>.5?'#7a5632':'#6a4a2c';ctx.fillRect(x+1,by-2,sgw-2,18);ctx.strokeStyle='#2a1c10';ctx.lineWidth=2;ctx.strokeRect(x+1,by-2,sgw-2,18);
    ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(x+4,by+4,sgw-8,2);ctx.fillRect(x+6,by+10,sgw-12,2);}
  if(N.bar<=0){ctx.fillStyle='rgba(120,70,30,.5)';for(let i=0;i<nb;i+=2)ctx.fillRect(i*sgw+6,by+6,8,4);}
  // zombies, units
  for(const z of N.zs)drawZombie(z,N.t);
  N.units.forEach((u,i)=>drawUnit(u,i===0));
  for(const f of N.fx){if(f.k==='tr'){ctx.strokeStyle='rgba(255,236,160,'+(f.life/f.max)+')';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(f.x1,f.y1);ctx.lineTo(f.x2,f.y2);ctx.stroke();}
    else if(f.k==='fl'){ctx.fillStyle='rgba(255,220,120,'+(f.life/f.max)+')';ctx.beginPath();ctx.arc(f.x,f.y,8,0,7);ctx.fill();}}
  ctx.restore();
  // vignette / low hp
  const L=lead(),hpf=L?L.s.hp/L.s.max:0;
  const vg=ctx.createRadialGradient(VW/2,VH*.55,VW*.4,VW/2,VH*.55,VH*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,6,.55)');ctx.fillStyle=vg;ctx.fillRect(-OX,0,VW+OX*2,VH);
  if(hpf<.35){ctx.fillStyle='rgba(160,20,10,'+(.18*(1-hpf/.35))+')';ctx.fillRect(-OX,0,VW+OX*2,VH);}
  // reticle
  if(N.aimP){const p=N.aimP;ctx.strokeStyle='rgba(255,230,160,.7)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,16,0,7);ctx.moveTo(p.x-24,p.y);ctx.lineTo(p.x-8,p.y);ctx.moveTo(p.x+8,p.y);ctx.lineTo(p.x+24,p.y);ctx.moveTo(p.x,p.y-24);ctx.lineTo(p.x,p.y-8);ctx.moveTo(p.x,p.y+8);ctx.lineTo(p.x,p.y+24);ctx.stroke();}
  // HUD
  const ui=nightUI(),top=SAT+8;
  T('NIGHT '+G.day+'/'+FINAL_DAY,14,top+12,20,C.amber);
  T('Zombies left: '+(N.total-N.kills),14,top+32,14,C.txt,'left','normal');
  bar(VW/2-70,top+6,140,8,N.bar/N.barMax,N.bar/N.barMax>.4?'#b98a4a':C.red);T('BARRICADE',VW/2,top+26,11,C.dim,'center');
  ctx.beginPath();ctx.arc(ui.pause.x,ui.pause.y,ui.pause.r,0,7);ctx.fillStyle='rgba(30,38,42,.8)';ctx.fill();ctx.fillStyle=C.txt;ctx.fillRect(ui.pause.x-5,ui.pause.y-6,3.5,12);ctx.fillRect(ui.pause.x+1.5,ui.pause.y-6,3.5,12);
  // bottom HUD
  const wid=curW(),w=WEAP[wid],mag=N.mags[wid]||0,pool=G.ammo[w.ammo],lu=lead();
  const bx=14,bb=VH-SAB-92;
  T(w.n.toUpperCase(),bx,bb,15,C.amber);
  const out=mag===0&&pool===0;
  T(out?'NO AMMO: using bat':(lu&&lu.rl>0?'RELOADING...':mag+' / '+pool+' '+AMMO_N[w.ammo]),bx,bb+20,out?15:19,out?C.red:C.txt);
  N.units.forEach((u,i)=>{const yy=bb+40+i*13;T(u.s.n,bx,yy,11,C.dim,'left','normal');bar(bx+44,yy-3,60,6,u.s.hp/u.s.max,u.s.hp>35?C.green:C.red);});
  circBtn(ui.reload,'RELOAD',lu&&lu.rl>0?.5:1,(N.mags[wid]||0)>=w.mag||pool<1);
  circBtn(ui.swap,'SWAP',1,!G.slots[1]);
  circBtn(ui.fix,'FIX',1,G.wood<1||N.bar>=N.barMax,N.fix);
  T('wood '+G.wood,ui.fix.x,ui.fix.y+38,11,C.dim,'center','normal');
  if(N.banner>0){const a=clamp(N.banner/.5,0,1);ctx.fillStyle='rgba(0,0,0,'+(.55*a)+')';ctx.fillRect(-OX,VH*.3,VW+OX*2,110);
    T(G.day>=FINAL_DAY?'FINAL NIGHT':'NIGHT '+G.day,VW/2,VH*.3+38,40,C.amber,'center');T(G.day>=FINAL_DAY?'Hold until the rescue arrives at dawn.':N.total+' are coming. Hold the line.',VW/2,VH*.3+78,16,C.txt,'center','normal');}
  if(N.paused){ctx.fillStyle='rgba(0,0,0,.7)';ctx.fillRect(-OX,0,VW+OX*2,VH);T('PAUSED',VW/2,VH*.34,36,C.txt,'center');
    btn(VW/2-90,VH*.42,180,50,'Resume',()=>{N.paused=false;});
    btn(VW/2-90,VH*.42+64,180,50,'Quit run',()=>{for(const k in N.mags)G.ammo[WEAP[k].ammo]+=N.mags[k];N=null;G.hour=HOUR0;persist();setState('menu');},{tc:C.red});}
}
function circBtn(c,label,a,dis,on){ctx.globalAlpha=dis?.35:a;ctx.beginPath();ctx.arc(c.x,c.y,c.r,0,7);ctx.fillStyle=on?'#8a6a2a':'rgba(36,46,52,.9)';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=C.line;ctx.stroke();T(label,c.x,c.y+1,c.r>30?13:11,C.txt,'center');ctx.globalAlpha=1;}

/* ---------- rendering: day ---------- */
function renderDay(){
  btns=[];bgGrad('#1c1a18','#0d1013');
  const sky=(G.hour-HOUR0)/12;
  let y=SAT+8;
  T('DAY '+G.day+' / '+FINAL_DAY,16,y+16,30,C.amber);T(fmtHour(G.hour),VW-16,y+16,28,G.hour>=15?C.red:C.txt,'right');
  y+=40;bar(16,y,VW-32,6,sky,'#d98a2a','#0a0c0e');ctx.fillStyle=C.txt;ctx.beginPath();ctx.arc(16+(VW-32)*clamp(sky,0,1),y+3,6,0,7);ctx.fill();
  y+=18;
  // resources
  const rs=[['🥫',G.food,'Food'],['🪵',G.wood,'Wood'],['💊',G.med,'Meds'],['▪',G.ammo.p,'9mm'],['▪',G.ammo.s,'Shells'],['▪',G.ammo.r,'Rifle']];
  const cw=(VW-32-16)/3;
  rs.forEach((r,i)=>{const x=16+(i%3)*(cw+8),yy=y+Math.floor(i/3)*34;rr(x,yy,cw,28,7);ctx.fillStyle=C.panel;ctx.fill();
    if(i<3)T(r[0],x+14,yy+15,15,C.txt,'center');else{ctx.fillStyle=C.amber;ctx.fillRect(x+9,yy+11,10,6);}
    T(String(r[1]),x+30,yy+15,18,r[1]<=0?C.red:C.txt);T(r[2],x+cw-8,yy+15,12,C.dim,'right','normal');});
  y+=72;
  // survivors
  const sw=(VW-32-16)/3;
  for(let i=0;i<3;i++){const x=16+i*(sw+8),s=G.surv[i];rr(x,y,sw,52,8);ctx.fillStyle=C.panel;ctx.fill();
    if(s){T(s.n,x+8,y+14,15);bar(x+8,y+28,sw-16,7,s.hp/s.max,s.hp>35?C.green:C.red);
      const can=G.med>0&&s.hp<s.max;T(can?'tap: use medkit':Math.round(s.hp)+' HP',x+8,y+43,11,can?C.amber:C.dim,'left','normal');
      btns.push({x,y,w:sw,h:52,fn:()=>healSurv(s),dis:!can});}
    else{T('empty',x+sw/2,y+26,13,'#3a444a','center','normal');}}
  y+=62;
  // locations
  T('WHERE TO SEARCH (1 hour each)',16,y+6,12,C.dim,'left','normal');y+=18;
  const lw=(VW-32-8)/2,lh=58,late=G.hour>=HOUR1;
  LOC.forEach((L,i)=>{const x=16+(i%2)*(lw+8),yy=y+Math.floor(i/2)*(lh+7),busy=G.busy&&G.busy.i===i;
    btn(x,yy,lw,lh,'',()=>startSearch(i),{dis:late||!!G.busy&&!busy,col:busy?'#2f3a30':C.panel2});
    T(L.n,x+10,yy+16,15,late?'#58626a':C.txt);
    for(let k=0;k<5;k++){ctx.fillStyle=k<Math.round(L.risk*8)?C.red:'#2c3438';ctx.fillRect(x+10+k*9,yy+30,7,7);}
    T('danger',x+60,yy+34,10,C.dim,'left','normal');
    bar(x+10,yy+45,lw-20,5,G.stock[i],G.stock[i]>.5?'#8aa05a':'#a0743a');
    if(busy)bar(x,yy+lh-5,lw,5,G.busy.t/G.busy.dur,C.amber);});
  y+=4*(lh+7)+2;
  // loadout
  T('WEAPONS',16,y+16,12,C.dim,'left','normal');
  for(let i=0;i<2;i++){const x=104+i*((VW-120)/2+4),w=(VW-120)/2-4,wn=G.slots[i]?WEAP[G.slots[i]].n:'(empty)';
    btn(x,y,w,32,wn,()=>cycleSlot(i),{sz:15,col:C.panel});}
  y+=42;
  // actions
  const aw=(VW-32-16)/3,disA=late||!!G.busy;
  btn(16,y,aw,48,'Fortify',doFortify,{dis:disA||G.barLvl>=5||G.wood<fortCost(),sub:G.barLvl>=5?'max':'🪵'+fortCost()+'  Lv'+G.barLvl,sz:16});
  btn(16+aw+8,y,aw,48,'Rest',doRest,{dis:disA,sub:'+8 HP, 1h',sz:16});
  btn(16+(aw+8)*2,y,aw,48,late?'Night falls':'Night',()=>{if(!G.busy)startNight();},{col:late?'#5a3326':'#3a2a1c',line:C.amber,tc:C.amber,sub:late?'tap':'skip ahead',sz:16});
  y+=58;
  // log
  const ly=y,lb=VH-SAB-6;rr(16,ly,VW-32,Math.max(40,lb-ly),8);ctx.fillStyle='#0f1316';ctx.fill();
  const lines=G.log.slice(-Math.max(1,Math.floor((lb-ly-8)/17)));lines.forEach((s,i)=>T(s,26,ly+14+i*17,13,i===lines.length-1?C.txt:C.dim,'left','normal'));
}

/* ---------- rendering: other screens ---------- */
function renderMenu(){
  btns=[];bgGrad('#0e1418','#07090b');
  ctx.fillStyle='#d9cfa8';ctx.beginPath();ctx.arc(VW*.74,VH*.17,34,0,7);ctx.fill();ctx.fillStyle='rgba(13,16,19,.35)';ctx.beginPath();ctx.arc(VW*.74-8,VH*.17-6,34,0,7);ctx.fill();
  const g=VH*.62;ctx.fillStyle='#10161a';for(let i=0;i<9;i++){const w=36+(i*37)%30,h=70+(i*53)%110;ctx.fillRect(i*(VW/8)-8,g-h,w,h);ctx.fillStyle=i%2?'#10161a':'#12191d';}
  ctx.fillStyle='#0a0e10';ctx.fillRect(-OX,g,VW+OX*2,VH-g);
  for(const z of MENU_Z){z.x+=z.s*.016*0.6;if(z.x>VW+30)z.x=-30;z.ph+=.08;const yy=g+14+z.sc*20;ctx.save();ctx.translate(z.x,yy);ctx.scale(z.sc,z.sc);
    ctx.fillStyle='#1b2418';ctx.fillRect(-4,-26+Math.sin(z.ph)*1,8,24);ctx.beginPath();ctx.arc(0,-30,5,0,7);ctx.fill();ctx.fillRect(2,-24,12,3);ctx.fillRect(2,-19,12,3);ctx.restore();}
  T('DEAD',VW/2,VH*.28,64,C.txt,'center');T('HOURS',VW/2,VH*.28+58,64,C.red,'center');
  T('Survive 10 days until the rescue.',VW/2,VH*.28+104,16,C.dim,'center','normal');
  let y=VH*.62+30;
  if(hasSave&&G)btn(VW/2-120,y,240,54,'Continue',()=>{setState('day');},{col:'#3a2a1c',line:C.amber,tc:C.amber,sub:'Day '+G.day,sz:20}),y+=64;
  btn(VW/2-120,y,240,hasSave?44:54,'New game',()=>{newGame();hasSave=true;},{sz:hasSave?16:20});y+=hasSave?54:64;
  btn(VW/2-120,y,114,40,M.mute?'Sound: off':'Sound: on',()=>{M.mute=!M.mute;persist();},{sz:14});
  btn(VW/2+6,y,114,40,'How to play',()=>setState('help'),{sz:14});
  T('Best: day '+(M.best||0)+'/'+FINAL_DAY+'   Wins: '+(M.wins||0)+'   v'+VERSION,VW/2,VH-SAB-16,12,C.dim,'center','normal');
}
function renderHelp(){
  btns=[];bgGrad('#12181c','#0b0e10');let y=SAT+40;T('HOW TO PLAY',VW/2,y,28,C.amber,'center');y+=44;
  const L=['GOAL: hold out for 10 days. On the 10th night the rescue is coming, but the biggest horde comes first.',
    'DAY: spend 12 hours searching places for food, wood, ammo and weapons. Riskier places pay better, and any search can end in an ambush.',
    'Tap a survivor to use a medkit. Fortify strengthens the barricade. Rest heals a little.',
    'NIGHT: you stand behind the barricade. Touch and hold to aim and fire. RELOAD, or SWAP between your two weapons.',
    'Hold FIX to spend wood repairing. Survivors beside you shoot with the 9mm pool. At dawn everyone eats one food.',
    'Out of ammo? You will swing a bat.'];
  L.forEach(s=>{wrap(s,28,y,VW-56,15,C.txt,19).forEach(l=>{T(l.t,28,l.y,15,C.txt,'left','normal');y=l.y+19;});y+=10;});
  btn(VW/2-90,VH-SAB-70,180,50,'Back',()=>setState('menu'));
}
function wrap(s,x,y,w,sz,col,lh){ctx.font='normal '+sz+'px '+FONT;const words=s.split(' '),out=[];let cur='',yy=y;for(const wd of words){const t=cur?cur+' '+wd:wd;if(ctx.measureText(t).width>w&&cur){out.push({t:cur,y:yy});yy+=lh;cur=wd;}else cur=t;}out.push({t:cur,y:yy});return out;}
function renderDawn(){
  btns=[];bgGrad('#3a2a22','#12100f');const d=G.dawn;
  ctx.fillStyle='#d98a2a';ctx.beginPath();ctx.arc(VW/2,VH*.22,46,0,7);ctx.fill();
  T('YOU SURVIVED NIGHT '+d.day,VW/2,VH*.22+86,26,C.txt,'center');
  let y=VH*.22+126;d.lines.forEach(s=>{T(s,VW/2,y,16,C.txt,'center','normal');y+=26;});
  T('Food '+G.food+'   9mm '+G.ammo.p+'   Shells '+G.ammo.s+'   Rifle '+G.ammo.r,VW/2,y+10,14,C.dim,'center','normal');
  btn(VW/2-110,VH-SAB-90,220,56,'Start Day '+G.day,()=>setState('day'),{col:'#3a2a1c',line:C.amber,tc:C.amber,sz:20});
}
function renderWin(){
  btns=[];bgGrad('#4a3322','#14100e');
  ctx.fillStyle='#e8a83a';ctx.beginPath();ctx.arc(VW/2,VH*.2,54,0,7);ctx.fill();
  T('RESCUE',VW/2,VH*.2+98,48,C.txt,'center');T('Helicopters at first light.',VW/2,VH*.2+138,18,C.txt,'center','normal');
  T('You held out for '+FINAL_DAY+' days.',VW/2,VH*.2+168,18,C.amber,'center','normal');
  T('Zombies killed: '+G.kills+'   Survivors: '+G.surv.length,VW/2,VH*.2+200,15,C.dim,'center','normal');
  btn(VW/2-110,VH-SAB-130,220,52,'Play again',()=>{newGame();hasSave=true;},{sz:20,col:'#3a2a1c',line:C.amber,tc:C.amber});
  btn(VW/2-110,VH-SAB-70,220,44,'Menu',()=>setState('menu'),{sz:16});
}
function renderOver(){
  btns=[];bgGrad('#2a0f0d','#0b0707');
  T('YOU DIED',VW/2,VH*.28,50,C.red,'center');T('Fell on day '+G.day+' of '+FINAL_DAY,VW/2,VH*.28+54,22,C.txt,'center');
  T('Zombies killed: '+G.kills,VW/2,VH*.28+88,16,C.dim,'center','normal');T('Best: day '+M.best,VW/2,VH*.28+112,16,C.dim,'center','normal');
  btn(VW/2-110,VH*.58,220,56,'Try again',()=>{newGame();hasSave=true;},{sz:20});
  btn(VW/2-110,VH*.58+68,220,46,'Menu',()=>{hasSave=false;setState('menu');},{sz:16});
}

/* ---------- loop ---------- */
let lastT=0;
function frame(ts){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,lastT?(ts-lastT)/1000:.016);lastT=ts;stateT+=dt;
  if(state==='day'&&G&&G.busy){G.busy.t+=dt;if(G.busy.t>=G.busy.dur){finishSearch();if(state==='day')persist();}}
  if(state==='night'&&N)updateNight(dt);
  ctx.setTransform(DPR*SC,0,0,DPR*SC,(OX*SC)*DPR,0);
  ctx.fillStyle=C.bg;ctx.fillRect(-OX-10,-10,VW+OX*2+20,VH+20);
  if(state==='night'&&N){btns=[];renderNight();}
  else if(state==='day'&&G)renderDay();
  else if(state==='dawn'&&G)renderDawn();
  else if(state==='over'&&G)renderOver();
  else if(state==='win'&&G)renderWin();
  else if(state==='help')renderHelp();
  else renderMenu();
}
loadSave();
window.__dh={get G(){return G;},get N(){return N;},get state(){return state;},set state(v){setState(v);},newGame,startNight,startSearch,finishSearch,endNight,doFortify,doRest,hitAt(x,y){const p={x,y,role:null};onDown(p);},setBot(b){BOT=b;},get M(){return M;},VW:()=>VW,VH:()=>VH};
requestAnimationFrame(frame);
