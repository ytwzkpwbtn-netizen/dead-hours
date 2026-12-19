/* ---------- day phase logic ---------- */
function newGame(){G=newRun();M.runs++;hasSave=true;setState('day');persist();}
function gameOver(reason){G.alive=false;G.reason=reason;M.best=Math.max(M.best,G.town.stage*10+G.day);setState('over');sfx('bad');N=null;try{localStorage.setItem(SAVE_KEY,JSON.stringify({M,run:null}));}catch(e){}hasSave=false;}
function openBuilding(i){const b=G.town.bs[i];if(!b||b.searched||G.ui)return;if(b.hours>G.hours){sfx('bad');G.flash={t:1.2,s:'Only '+G.hours+'h left today, this needs '+b.hours+'h.'};return;}G.ui={k:'confirm',i};sfx('tap');}
function startSearch(i){const b=G.town.bs[i];if(!b||b.searched||b.hours>G.hours)return;G.ui={k:'search',i,t:0,dur:.5+.22*b.hours};sfx('door');}
function finishSearch(){
  const i=G.ui.i,b=G.town.bs[i],L=b.loot,items=[];
  b.searched=true;G.hours-=b.hours;
  if(L.sup>0){G.supplies+=L.sup;items.push({c:'#c9a45a',s:'+'+L.sup+' day'+(L.sup>1?'s':'')+' of supplies'});}
  if(L.surv){if(G.crew.length<MAX_CREW){const nm=pick(NAMES.filter(n=>!G.crew.some(c=>c.n===n)));G.crew.push({n:nm,sk:ri(0,3),jk:ri(0,4),pn:ri(0,3),hair:pick(['#2b2118','#5a3a1e','#8a6a2a','#1b1b1b','#7a2a1a']),cap:Math.random()<.3?pick(['#3a4452','#4e3a34','#45473a']):null,lh:Math.random()<.35});G.rescued++;items.push({c:'#86a062',s:'Survivor found: '+nm+' joins you'});}else{G.supplies++;items.push({c:'#c9a45a',s:'+1 day of supplies (camp is full)'});}}
  if(L.wp){const id=L.fixed&&!G.weapons.includes(L.fixed)?L.fixed:pickWeapon(G.town.tier,G.weapons);if(id){G.weapons.push(id);items.push({c:'#ddd6c6',s:'Weapon: '+WEAPONS[id].n});}else{G.supplies++;items.push({c:'#c9a45a',s:'+1 day of supplies'});}}
  if(L.trap){G.traps[L.trap.k]+=L.trap.n;items.push({c:'#b98458',s:'Traps: '+L.trap.n+' x '+TRAPS[L.trap.k].n});}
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

/* ---------- town map: aerial view ---------- */
const HINT={'$':'Shops like this often hold supplies.',gun:'A likely spot for weapons and traps.',gas:'Fuel, supplies, maybe traps.','':'Homes and clinics are where survivors turn up.'};
function srand(s){s=Math.abs(s|0)%2147483646+1;return()=>(s=s*16807%2147483647)/2147483647;}
const ROOF={house:['#5a4b43','#4b4846','#63574b','#47423d','#584038'],apt:['#56595b','#5a5550'],corner:['#5d5a53'],mart:['#5f625e'],bank:['#5e6064'],gun:['#4f4a45'],police:['#4f555a'],army:['#4f533f'],gas:['#5a5650'],clinic:['#636765']};
function acUnit(x,y){ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(x+2,y+2,10,8);ctx.fillStyle='#8a8d8c';ctx.fillRect(x,y,10,8);ctx.beginPath();ctx.arc(x+5,y+4,2.6,0,7);ctx.fillStyle='#3a3c3d';ctx.fill();}
function tree(x,y,r){ell(x+3,y+4,r,r*.9,0,'rgba(0,0,0,.35)');const g=ctx.createRadialGradient(x-r*.3,y-r*.3,1,x,y,r);g.addColorStop(0,'#4d5a3a');g.addColorStop(1,'#263020');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}
function drawBuilding(b,x,y,w,h){
  const r=srand(b.cell*131+17+G.town.stage*977),t=b.type,base=ROOF[t][Math.floor(r()*ROOF[t].length)];
  if(t==='house'){
    ctx.fillStyle='#3e4632';ctx.fillRect(x,y,w,h);ctx.strokeStyle='rgba(170,160,140,.22)';ctx.lineWidth=1;ctx.strokeRect(x+2.5,y+2.5,w-5,h-5);
    tree(x+10+r()*12,y+h-14,7+r()*4);
    const fw=w*.6,fh=h*.5,fx=x+(w-fw)/2+(r()-.5)*10,fy=y+8+r()*5;
    ctx.fillStyle='#4a4945';ctx.fillRect(fx+fw-16,fy+fh,12,y+h-fy-fh);
    ctx.fillStyle='rgba(0,0,0,.42)';ctx.fillRect(fx+5,fy+6,fw,fh);
    ctx.fillStyle=shade(base,14);ctx.fillRect(fx,fy,fw,fh/2);ctx.fillStyle=shade(base,-16);ctx.fillRect(fx,fy+fh/2,fw,fh/2);
    ctx.strokeStyle='rgba(0,0,0,.16)';ctx.lineWidth=.8;ctx.beginPath();for(let yy=fy+4;yy<fy+fh;yy+=4){ctx.moveTo(fx,yy);ctx.lineTo(fx+fw,yy);}ctx.stroke();
    ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(fx,fy+fh/2-.7,fw,1.4);ctx.fillStyle='#463a33';ctx.fillRect(fx+fw*.72,fy+4,6,7);
    ctx.strokeStyle='rgba(0,0,0,.5)';ctx.lineWidth=1;ctx.strokeRect(fx,fy,fw,fh);
  }else if(t==='gas'){
    ctx.fillStyle='#46453f';ctx.fillRect(x,y,w,h);ctx.fillStyle='rgba(0,0,0,.25)';for(let i=0;i<5;i++)floorBlobFlat(x+r()*w,y+r()*h,8+r()*10);
    ctx.fillStyle='rgba(0,0,0,.4)';ctx.fillRect(x+w*.08+5,y+8+5,w*.5,h*.48);ctx.fillStyle='#8a8880';ctx.fillRect(x+w*.08,y+8,w*.5,h*.48);ctx.fillStyle='rgba(0,0,0,.12)';ctx.fillRect(x+w*.08,y+8+h*.24,w*.5,h*.24);
    ctx.fillStyle='#6a3a2e';ctx.fillRect(x+w*.08,y+8,w*.5,3);
    ctx.fillStyle='rgba(0,0,0,.4)';ctx.fillRect(x+w*.66+4,y+h*.34+4,w*.28,h*.42);ctx.fillStyle=shade(base,6);ctx.fillRect(x+w*.66,y+h*.34,w*.28,h*.42);acUnit(x+w*.72,y+h*.42);
  }else{
    const big=t==='mart'||t==='police'||t==='army',m=big?5:9,fx=x+m,fy=y+m,fw=w-m*2,fh=h-m*2-(t==='mart'?14:0);
    if(t==='mart'||t==='bank'||t==='corner'){ctx.fillStyle='#45443f';ctx.fillRect(x,y,w,h);ctx.strokeStyle='rgba(210,205,190,.22)';ctx.lineWidth=1;ctx.beginPath();for(let k=x+8;k<x+w;k+=10){ctx.moveTo(k,y+h-12);ctx.lineTo(k,y+h-2);}ctx.stroke();}
    else{ctx.fillStyle='#3e4632';ctx.fillRect(x,y,w,h);}
    ctx.fillStyle='rgba(0,0,0,.42)';ctx.fillRect(fx+6,fy+7,fw,fh);
    ctx.fillStyle=base;ctx.fillRect(fx,fy,fw,fh);
    ctx.strokeStyle=shade(base,22);ctx.lineWidth=2;ctx.strokeRect(fx+1.5,fy+1.5,fw-3,fh-3);
    for(let k=0;k<50;k++){ctx.fillStyle=k%2?'rgba(0,0,0,.08)':'rgba(255,255,255,.04)';ctx.fillRect(fx+3+r()*(fw-6),fy+3+r()*(fh-6),1.5,1.5);}
    const n=1+Math.floor(r()*3);for(let k=0;k<n;k++)acUnit(fx+6+r()*(fw-22),fy+6+r()*(fh-20));
    if(t==='mart'){ctx.fillStyle='rgba(150,170,180,.35)';for(let k=0;k<3;k++)ctx.fillRect(fx+fw*.3+k*fw*.18,fy+fh*.35,fw*.1,fh*.3);}
    if(t==='police'){ctx.strokeStyle='rgba(200,200,190,.35)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(fx+fw*.7,fy+fh*.5,Math.min(fw,fh)*.22,0,7);ctx.stroke();T('H',fx+fw*.7,fy+fh*.5+1,11,'rgba(200,200,190,.4)','center');}
    if(t==='clinic'){ctx.fillStyle='rgba(170,60,50,.6)';ctx.fillRect(fx+fw*.65,fy+8,12,4);ctx.fillRect(fx+fw*.65+4,fy+4,4,12);}
    if(t==='army'){ctx.fillStyle='rgba(0,0,0,.2)';for(let k=0;k<3;k++)ctx.fillRect(fx,fy+fh*(k+1)/4,fw,1.5);}
    ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=1;ctx.strokeRect(fx,fy,fw,fh);
  }
}
function floorBlobFlat(x,y,r){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(0,0,0,.3)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
function hintIcon(kind,x,y){rr(x-10,y-9,20,18,4);ctx.fillStyle='rgba(10,12,14,.78)';ctx.fill();
  if(kind==='$')T('$',x,y+1,12,'#c9a45a','center');
  else if(kind==='gun'){ctx.fillStyle='#b8b2a2';ctx.fillRect(x-6,y-3,12,3);ctx.fillRect(x-6,y,4,5);}
  else if(kind==='gas'){ctx.fillStyle='#b8b2a2';ctx.fillRect(x-4,y-5,7,10);ctx.fillStyle='#8a3a2e';ctx.fillRect(x-2.5,y-3,4,3);}
  else if(kind==='med'){ctx.fillStyle='#b9473a';ctx.fillRect(x-5,y-1.5,10,3);ctx.fillRect(x-1.5,y-5,3,10);}}
let MAPCACHE=null;
function drawTownMap(x0,y0,w,h){
  const T0=G.town,key=T0.n+'|'+w+'|'+h+'|'+T0.bs.map(b=>b.searched?1:0).join('');
  if(!MAPCACHE||MAPCACHE.key!==key){const c=makeCanvas(w*2,h*2);withCtx(c,2,()=>drawMapBase(T0,w,h));MAPCACHE={key,c};}
  ctx.drawImage(MAPCACHE.c,x0,y0,w,h);
  const cw=w/4,ch=h/3,occ={};T0.bs.forEach((b,i)=>occ[b.cell]=i);
  for(let cell=0;cell<12;cell++){
    if(occ[cell]===undefined)continue;
    const i=occ[cell],b=T0.bs[i],can=b.hours<=G.hours,bx=x0+(cell%4)*cw+9,by=y0+Math.floor(cell/4)*ch+9,bw=cw-18,bh=ch-18;
    rr(bx+4,by+bh-22,bw-8,18,5);ctx.fillStyle='rgba(8,10,12,.8)';ctx.fill();
    T(BT[b.type].n,bx+10,by+bh-13,11.5,b.searched?'#7a8084':C.txt);
    if(!b.searched)T(b.hours+'h',bx+bw-10,by+bh-13,12,can?C.amber:'#c07060','right');else T('searched',bx+bw-10,by+bh-13,10,'#7a8084','right','normal');
    const hk=BT[b.type].hint||(b.type==='clinic'?'med':'');if(hk&&!b.searched)hintIcon(hk,bx+bw-14,by+14);
    if(!can&&!b.searched){ctx.fillStyle='rgba(6,8,10,.35)';ctx.fillRect(bx,by,bw,bh);}
    btns.push({x:bx,y:by,w:bw,h:bh,fn:()=>openBuilding(i)});
  }
}
function drawMapBase(T0,w,h){
  ctx.fillStyle='#383e30';ctx.fillRect(0,0,w,h);
  for(let i=0;i<500;i++){ctx.fillStyle=i%3?'rgba(0,0,0,.08)':'rgba(255,250,220,.03)';ctx.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*3,1.5+Math.random()*2);}
  const cw=w/4,ch=h/3;
  ctx.fillStyle='#55544e';for(let c=0;c<=4;c++)ctx.fillRect(c*cw-9,0,18,h);for(let r=0;r<=3;r++)ctx.fillRect(0,r*ch-9,w,18);
  ctx.fillStyle='#2c2d2f';for(let c=0;c<=4;c++)ctx.fillRect(c*cw-6,0,12,h);for(let r=0;r<=3;r++)ctx.fillRect(0,r*ch-6,w,12);
  ctx.fillStyle='rgba(170,160,120,.35)';for(let c=1;c<4;c++)for(let y=0;y<h;y+=18)ctx.fillRect(c*cw-.7,y,1.4,8);for(let r=1;r<3;r++)for(let x=0;x<w;x+=18)ctx.fillRect(x,r*ch-.7,8,1.4);
  ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=.8;for(let k=0;k<14;k++){let x=Math.random()*w,y=Math.random()*h;ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<4;j++){x+=Math.random()*14-7;y+=Math.random()*14-7;ctx.lineTo(x,y);}ctx.stroke();}
  // a couple of wrecked cars on the roads
  for(let k=0;k<3;k++){const vert=Math.random()<.5,cx=vert?Math.round(1+Math.random()*2)*cw:Math.random()*w,cy=vert?Math.random()*h:Math.round(1+Math.random())*ch;ctx.save();ctx.translate(cx,cy);ctx.rotate((vert?Math.PI/2:0)+Math.random()*.5-.25);ctx.fillStyle='rgba(0,0,0,.4)';ctx.fillRect(-9,-4,20,10);ctx.fillStyle=pick(['#4a4e52','#5a3a32','#3e4a42']);ctx.fillRect(-10,-5,20,10);ctx.fillStyle='rgba(20,24,28,.7)';ctx.fillRect(-4,-4,8,8);ctx.restore();}
  const occ={};T0.bs.forEach((b,i)=>occ[b.cell]=i);
  for(let cell=0;cell<12;cell++){
    const bx=(cell%4)*cw+9,by=Math.floor(cell/4)*ch+9,bw=cw-18,bh=ch-18;
    if(occ[cell]===undefined){ctx.fillStyle='#343b2c';ctx.fillRect(bx,by,bw,bh);const r=srand(cell*53+T0.stage*31);for(let k=0;k<6;k++)tree(bx+10+r()*(bw-20),by+10+r()*(bh-20),6+r()*6);continue;}
    const b=T0.bs[occ[cell]];drawBuilding(b,bx,by,bw,bh);
    if(b.searched){ctx.fillStyle='rgba(10,12,14,.55)';ctx.fillRect(bx,by,bw,bh);}
  }
}
function chip(x,y,w,h,label,val,col){rr(x,y,w,h,7);ctx.fillStyle=C.panel2;ctx.fill();T(label,x+9,y+h/2,10.5,C.dim,'left','normal');T(String(val),x+w-9,y+h/2+1,18,col||C.txt,'right');}
function renderDay(){
  btns=[];const t=G.town;
  ctx.fillStyle='#101315';ctx.fillRect(0,0,VW,VH);
  const tb=ctx.createLinearGradient(0,0,0,46);tb.addColorStop(0,'#1d2226');tb.addColorStop(1,'#14181b');ctx.fillStyle=tb;ctx.fillRect(0,0,VW,46);ctx.fillStyle='#000';ctx.fillRect(0,46,VW,1.5);
  TS('DAY '+G.day,PADL,22,22,C.amber);T('of '+DAYS_LIMIT,PADL+72,24,12,C.dim,'left','normal');
  T(t.n,VW/2,16,18,C.txt,'center');T(G.log[G.log.length-1]||'',VW/2,35,11,C.dim,'center','normal');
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
  T('Shelter: '+INT[t.inside].where,px+10,172,10.5,C.dim,'left','normal');
  const rep=7+3*G.crew.length;
  btn(px+10,184,panelW-20,38,'Repair (1h)',repairHour,{dis:!!G.ui||G.hours<1||G.bar>=t.barMax,sub:G.bar>=t.barMax?'fully repaired':'+'+rep+' HP',sz:15});
  btn(px+10,228,panelW-20,44,G.hours<=0?'Night falls':'Prepare for night',toPrep,{c1:'#3e2e1e',c2:'#2c2116',line:C.amber,tc:C.amber,sz:16,sub:G.hours>0?'skips '+G.hours+'h':'',dis:!!G.ui});
  const nx=STAGES[t.stage+1];
  if(nx)btn(px+10,278,panelW-20,40,'Travel on...',toTravel,{sz:15,dis:!!G.ui,sub:nx.length>1?'choose a route':nx[0].trav+' days'});
  btn(px+10,VH-48,panelW-20,34,'Menu',()=>{persist();setState('menu');},{sz:13,dis:!!G.ui});
  if(G.flash&&G.flash.t>0){rr(mx+mw/2-190,VH-50,380,30,8);ctx.fillStyle='rgba(100,30,22,.95)';ctx.fill();T(G.flash.s,mx+mw/2,VH-35,13,C.txt,'center');}
  if(G.ui)renderModal();
}
function modalCard(w,h,dim,yOff){btns.push({x:0,y:0,w:VW,h:VH,fn:()=>{}});ctx.fillStyle='rgba(0,0,0,'+(dim===undefined?.65:dim)+')';ctx.fillRect(0,0,VW,VH);const x=(VW-w)/2,y=(VH-h)/2+(yOff||0);rr(x,y,w,h,12);const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#232a2f');g.addColorStop(1,'#171c20');ctx.fillStyle=g;ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#3c474e';ctx.stroke();return{x,y};}
function renderModal(){
  const u=G.ui,b=G.town.bs[u.i],d=BT[b.type];
  if(u.k==='confirm'){const m=modalCard(360,196);
    TS(d.n,m.x+180,m.y+32,24,C.amber,'center');T('Takes '+b.hours+' hours  ·  you have '+G.hours+'h',m.x+180,m.y+64,14,C.txt,'center');
    T(HINT[d.hint]||'',m.x+180,m.y+90,12,C.dim,'center','normal');
    btn(m.x+24,m.y+126,150,44,'Search',()=>startSearch(u.i),{c1:'#3e2e1e',c2:'#2c2116',line:C.amber,tc:C.amber,sz:17});
    btn(m.x+186,m.y+126,150,44,'Cancel',()=>{G.ui=null;},{sz:15});}
  else if(u.k==='search'){const m=modalCard(360,140);
    TS('Searching the '+d.n.toLowerCase()+'...',m.x+180,m.y+42,18,C.txt,'center');bar(m.x+40,m.y+78,280,8,u.t/u.dur,'#b98f48');T(b.hours+' hours pass',m.x+180,m.y+108,12,C.dim,'center','normal');}
  else{const m=modalCard(400,60+Math.max(1,u.items.length)*30+84);
    TS(d.n,m.x+200,m.y+30,20,C.amber,'center');
    if(!u.items.length)T('Nothing but dust and broken glass.',m.x+200,m.y+74,15,C.dim,'center','normal');
    u.items.forEach((it,k)=>{ctx.fillStyle=it.c;ctx.fillRect(m.x+44,m.y+70+k*30,8,8);T(it.s,m.x+64,m.y+74+k*30,15,C.txt);});
    const by=m.y+60+Math.max(1,u.items.length)*30+22;
    if(G.hours<=0)btn(m.x+100,by,200,42,'Night falls...',()=>{G.ui=null;toPrep();},{sz:16,c1:'#3e2e1e',c2:'#2c2116',line:C.amber,tc:C.amber});
    else btn(m.x+100,by,200,42,'OK',()=>{G.ui=null;},{sz:16});}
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
