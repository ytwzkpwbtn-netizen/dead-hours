/* ---------- prepare for night: arm the group on a shadow board, then slide across to lay traps ---------- */
let PG={x:0,target:0,drag:null,info:-1,msg:null};
const ARR_W=62;
function toPrep(){if(G.ui)return;validateLoad();if(!G.prepDone){autoLoadout();G.prepDone=true;}G.placed=G.placed||[];G.phase='prep';PG={x:0,target:0,drag:null,info:-1,msg:null};setState('prep');persist();}
function placeTrap(k,x,y){if(trapLeft(k)<=0)return false;G.placed.push({k,x,y});sfx('tap');return true;}
function trapLeft(k){return G.traps[k]-G.placed.filter(t=>t.k===k).length;}
function trapOk(x,y){return y>=LANE_T&&y<=LANE_B&&x>PADL+ARR_W+8&&x<bxAt(y)-46;}
function prepSettled(){return Math.abs(PG.x-PG.target*VW)<1;}
function inR(x,y,r){return x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;}
function prepFlash(s){PG.msg={t:1.8,s};sfx('bad');}
const SHORT={club:'Pipe',machete:'Machete',fireaxe:'Axe',crossbow:'X-bow',flaregun:'Flares',doublebarrel:'Double',lever:'Lever',nailgun:'Nailgun',heavypistol:'Heavy',supsmg:'SupSMG',dmr:'DMR',molotov:'Molotov',pipebomb:'Pipe bomb',lmg:'LMG',grenadel:'Grenade',flamer:'Flamer',amr:'AMR',autoshot:'AutoSG',revolver:'.357',shotgun:'Shotgun',bow:'Bow',ump:'UMP',sawnoff:'Sawn-off',rifle:'Rifle',m4:'M4',ak:'AK-47',minigun:'Minigun',rpg:'RPG',chainsaw:'Chainsaw',uzi:'Uzi',pistol:'Pistol'};
function wName(id,w,sz){const n=wLabel(id).toUpperCase();return fitText(n,w,sz,'stencil')===n?n:fitText(SHORT[id].toUpperCase(),w,sz,'stencil');}

/* ---------- guns fitted into a box, and painted silhouettes for the shadow board ---------- */
function gunBox(id){const w=WEAPONS[id],L=w.len;switch(w.kind){case'blade':return[-8,L+3,-5,5];case'axe':return[-5,L+4,-10,7];case'xbow':return[-14,L,-16,15];case'throw':return[-8,8,-12,8];case'flame':return[-15,L+4,-9,10];case'pistol':return[-4,L,-4,8];case'bow':return[-16,10,-18,18];case'saw':return[-12,L+1,-7,5];case'smg':return[-12,L,-3,12];case'rifle':return[-14,L,-6,11];case'mini':return[-6,L+2,-6,16];case'rpg':return[-14,L+8,-7,11];default:return[-18,L,-7,6];}}
function gunFitS(id,mw,mh){const b=gunBox(id);return Math.min(mw/(b[1]-b[0]),mh/(b[3]-b[2]));}
function drawGunFit(id,cx,cy,mw,mh,rot){const b=gunBox(id),s=gunFitS(id,mw,mh);ctx.save();ctx.translate(cx,cy);if(rot)ctx.rotate(rot);ctx.scale(s,s);ctx.translate(-(b[0]+b[1])/2,-(b[2]+b[3])/2);drawGun(id);ctx.restore();}
const SIL={};
function gunSil(id,col){const key=id+col;if(SIL[key])return SIL[key];const b=gunBox(id),k=4,pad=3,c=makeCanvas((b[1]-b[0]+pad*2)*k,(b[3]-b[2]+pad*2)*k);
  withCtx(c,k,()=>{ctx.translate(pad-b[0],pad-b[2]);drawGun(id);});const g=c.getContext('2d');g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,c.width,c.height);return SIL[key]={c,b,pad};}
function drawGunSil(id,cx,cy,mw,mh,grow,col,alpha,rot){const S=gunSil(id,col),b=S.b,s=gunFitS(id,mw,mh)*(grow||1),w=(b[1]-b[0]+S.pad*2)*s,h=(b[3]-b[2]+S.pad*2)*s;
  ctx.save();ctx.globalAlpha=alpha;ctx.translate(cx,cy);if(rot)ctx.rotate(rot);ctx.drawImage(S.c,-w/2,-h/2,w,h);ctx.restore();}

/* ---------- armory layout (page-local coordinates) ---------- */
function armGeom(){
  const ax=VW-PADR-ARR_W,mainR=ax-10,mainW=mainR-PADL,n=G.crew.length;
  const u=Math.min(134,(mainW-8*n)/(1.5+n)),yw=Math.min(200,u*1.5);
  const cards=[{k:'you',x:PADL,w:yw}];let x=PADL+yw+8;G.crew.forEach((c,i)=>{cards.push({k:'crew',i,x,w:u});x+=u+8;});
  return{ax,mainR,mainW,cards,cy:44,ch:168,ry:220,rh:VH-220-50};
}
function socketRects(g){const out=[];for(const c of g.cards){if(c.k==='you'){out.push({k:'you',i:0,x:c.x+8,y:g.cy+90,w:c.w-16,h:35,lab:'MAIN'});out.push({k:'you',i:1,x:c.x+8,y:g.cy+129,w:c.w-16,h:34,lab:'BACKUP'});}else out.push({k:'crew',i:c.i,x:c.x+7,y:g.cy+114,w:c.w-14,h:48});}return out;}
function rackList(){return G.weapons.filter(id=>id!=='pistol').sort((a,b)=>WEAPONS[a].tier-WEAPONS[b].tier||WEAPONS[a].n.localeCompare(WEAPONS[b].n));}
function rackTiles(g){const ids=rackList(),x0=PADL+10,w=g.mainW-20,y0=g.ry+24,h=g.rh-30;
  let cols=Math.max(4,Math.floor((w+6)/112)),rows=Math.max(1,Math.ceil(ids.length/cols));if(rows>2){rows=3;cols=Math.max(cols,Math.ceil(ids.length/3));}
  const tw=(w-(cols-1)*6)/cols,th=Math.min(48,(h-(rows-1)*4)/rows);
  return ids.map((id,k)=>({id,x:x0+(k%cols)*(tw+6),y:y0+Math.floor(k/cols)*(th+4),w:tw,h:th}));}
function dragId(){return PG.drag&&PG.drag.type==='wp'&&PG.drag.moved?PG.drag.id:null;}

/* ---------- drawing the armory ---------- */
function drawCard(c,g){
  const x=c.x,y=g.cy,w=c.w,h=g.ch,you=c.k==='you',sv=you?YOU:G.crew[c.i];
  paper(x,y,w,h,you?'#dccfae':undefined);tape(x+w/2,y+2,34,you?-.05:(c.i%2?.08:-.08));
  const px=x+8,py=y+10,pw=w-16,ph=58;
  ctx.save();ctx.beginPath();ctx.rect(px,py,pw,ph);ctx.clip();
  const gr=ctx.createRadialGradient(px+pw/2,py+ph*.35,3,px+pw/2,py+ph/2,pw*.75);gr.addColorStop(0,'#5d4c3a');gr.addColorStop(1,'#181411');ctx.fillStyle=gr;ctx.fillRect(px,py,pw,ph);
  const wid=you?(G.load.you[0]||'pistol'):(G.load.crew[c.i]||'pistol');
  drawSurvivor(px+pw/2+8,py+ph+34,1.05,sv,Math.PI+.12,wid,0,{});
  ctx.fillStyle='rgba(255,236,200,.06)';ctx.fillRect(px,py,pw,ph);ctx.restore();
  ctx.strokeStyle='rgba(20,14,8,.75)';ctx.lineWidth=1.5;ctx.strokeRect(px,py,pw,ph);
  PAPER=true;
  T(fitText(you?'YOU':sv.n,w-10,15,'marker'),x+w/2,y+79,15,you?INK.red:INK.txt,'center','marker');
  if(!you){T(fitText((CLASSES[sv.cls]||{n:'Survivor'}).n+(sv.lv>1?' L'+sv.lv:''),w-10,10,'normal'),x+w/2,y+93,10,INK.txt,'center','normal');T(fitText((sv.wound?'WOUNDED - ':'')+(sv.perks||[]).filter(k=>PERKS[k]).map(k=>PERKS[k].n).join(', '),w-8,8.5,'normal'),x+w/2,y+105,8.5,sv.wound||(sv.perks||[]).some(k=>PERKS[k]&&PERKS[k].bad)?INK.red:INK.dim,'center','normal');}
  PAPER=false;
}
function drawSocket(s,tm,hover){
  const id=slotGet(s),d=PG.drag,lifted=d&&d.type==='wp'&&d.moved&&d.from&&d.from.k===s.k&&d.from.i===s.i,show=id&&!lifted,dr=dragId();
  plate(s.x,s.y,s.w,s.h);
  if(s.lab)T(s.lab,s.x+8,s.y+8,7.5,'#c0bbae','left','normal');
  if(show){
    const rk0=G.wround[id]||'std',chip=roundOpts(id).length>1||rk0!=='std';
    if(s.k==='you'){drawGunFit(id,s.x+36,s.y+s.h/2+3,50,20);TS(wName(id,s.w-74-(chip?30:0),10),s.x+66,s.y+s.h/2+3,10,'#ece4d0','left');}
    else{drawGunFit(id,s.x+s.w/2,s.y+20,s.w-16,22);TS(wName(id,s.w-8-(chip?34:0),9),s.x+(s.w-(chip?34:0))/2,s.y+s.h-9,9,'#ece4d0','center');}
    if(!WEAPONS[id].inf&&!WEAPONS[id].res)icon('ammo',s.x+s.w-9,s.y+9,.6,'#b8a882');
    const rk=G.wround[id]||'std';if(roundOpts(id).length>1||rk!=='std'){const bx=s.x+s.w-34,by=s.y+s.h-15;T(rk==='std'?'STD':ROUNDS[rk].l,bx+16,by+7,9,rk==='std'?'#b6ad9c':'#e0b060','center','stencil');btns.push({x:bx+BTNOX,y:by-2,w:32,h:16,fn:()=>cycleRound(id)});}
    const cd=condOf(id);if(cd<100&&!WEAPONS[id].inf){ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(s.x+8,s.y+s.h-6,s.w-16,3);ctx.fillStyle=cd<30?'#c8584a':cd<60?'#c9a04a':'#7a9a50';ctx.fillRect(s.x+8,s.y+s.h-6,(s.w-16)*cd/100,3);}}
  else{drawGunSil('pistol',s.k==='you'?s.x+30:s.x+s.w/2,s.k==='you'?s.y+s.h/2+2:s.y+19,28,14,1,'#cdbf9e',.22);
    T('pistol',s.k==='you'?s.x+56:s.x+s.w/2,s.k==='you'?s.y+s.h/2+3:s.y+s.h-9,9,'#b4aea0',s.k==='you'?'left':'center','normal');}
  if(dr){const ok=canHold(dr,s.k);ctx.save();ctx.setLineDash([5,3]);ctx.lineWidth=hover?3:2;
    ctx.strokeStyle=ok?'rgba(232,184,84,'+(hover?1:.55+.35*Math.sin(tm*8))+')':'rgba(200,64,44,.85)';ctx.strokeRect(s.x-2,s.y-2,s.w+4,s.h+4);ctx.restore();
    if(!ok)markerCross(s.x+s.w/2,s.y+s.h/2,Math.min(12,s.h*.32),'rgba(190,50,35,.9)');}
}
function drawRackTile(t){
  const id=t.id,h=holderOf(id),lifted=dragId()===id,w=WEAPONS[id],gx=t.x+t.w/2,gy=t.y+t.h*.4,gw=t.w-18,gh=t.h*.5;
  drawGunSil(id,gx,gy,gw,gh,1.14,'#cdbf9e',.3);
  if(!h&&!lifted){ell(gx-gw*.22,gy-gh*.55,1.6,1.6,0,'#77786f');ell(gx+gw*.22,gy-gh*.55,1.6,1.6,0,'#77786f');drawGunFit(id,gx,gy,gw,gh);}
  if(h)T(fitText('with '+(h.k==='you'?'you':G.crew[h.i].n),t.w-6,10.5,'marker'),gx,t.y+t.h-7,10.5,'#e0b870','center','marker');
  else TS(wName(id,t.w-8,9),gx,t.y+t.h-7,9,'#d6cab0','center');
  T(w.give?(w.auto?'AUTO':'TAP'):'YOU ONLY',t.x+4,t.y+6,7,w.give?'#b6ad9c':'#c98a6a','left','normal');
  if(!w.inf)icon('ammo',t.x+t.w-8,t.y+7,.62,'#c8ba9c');
  if(G.newW&&G.newW.includes(id)&&!h){labelTape(t.x+t.w-34,t.y+t.h-30,30,13,id.length*7,'rgba(200,70,50,.92)');T('NEW',t.x+t.w-19,t.y+t.h-23,8.5,'#f4e8d0','center','stencil');}
}
function renderArmory(tm){
  drawTable();const g=armGeom();
  TS('NIGHT '+(G.town.nights+1)+' - ARM THE GROUP',PADL,18,18,'#d8a04a');
  T('Holed up in '+INT[G.town.inside].where+', '+G.town.n,PADL+2,34,9.5,'#d2c5a6','left','normal');
  plate(g.mainR-112,6,112,30);icon('ammo',g.mainR-98,21,1,'#cfc4a8');T('AMMO',g.mainR-84,21,9,'#c0bbae','left','normal');TS(String(Math.floor(G.ammo)),g.mainR-8,22,16,G.ammo<20?'#d06a50':CREAM,'right');
  for(const c of g.cards)drawCard(c,g);
  if(!G.crew.length){const x=g.cards[0].x+g.cards[0].w+14;paper(x,g.cy+40,Math.min(230,g.mainR-x),54);PAPER=true;wrap('Survivors you find will join you here, each with a weapon slot of their own.',Math.min(230,g.mainR-x)-20,10.5,'normal').forEach((l,k)=>T(l,x+10,g.cy+58+k*14,10.5,INK.dim,'left','normal'));PAPER=false;}
  const sk=socketRects(g),d=PG.drag,lx=d?d.p.x+PG.x:-1;
  for(const s of sk)drawSocket(s,tm,d&&d.moved&&inR(lx,d.p.y,s));
  board(PADL,g.ry,g.mainW,g.rh,'dark');
  ctx.fillStyle='rgba(0,0,0,.42)';for(let yy=g.ry+14;yy<g.ry+g.rh-6;yy+=12)for(let xx=PADL+12;xx<PADL+g.mainW-6;xx+=12)ctx.fillRect(xx,yy,1.8,1.8);
  T('THE ARMORY',PADL+12,g.ry+13,12,'#d8ccb0','left','stencil');
  T(rackList().length?'drag a weapon onto someone, or tap it to hand it out':'only pistols so far - search gun shops and police stations',PADL+g.mainW-10,g.ry+13,9.5,'#c8ba9c','right','normal');
  for(const t of rackTiles(g))drawRackTile(t);
  btn(PADL,VH-44,86,34,'Menu',()=>{persist();setState('menu');},{kind:'tag',sz:12});
  btn(PADL+94,VH-44,104,34,'Auto-arm',()=>{autoLoadout();sfx('find');},{kind:'tag',sz:12});
  btn(PADL+206,VH-44,110,34,'Workbench',()=>{PG.bench=true;},{kind:'tag',sz:12});
  const tn=G.traps.bear+G.traps.mine+G.traps.gas+G.traps.wire;
  btn(g.ax,64,ARR_W,226,'LAY TRAPS',()=>{PG.target=1;sfx('tap');},{kind:'tall',vert:true,sz:15,line:C.amber});
  paper(g.ax+4,296,ARR_W-8,22);T(tn?tn+' trap'+(tn>1?'s':''):'no traps',g.ax+ARR_W/2,307,9.5,tn?INK.txt:INK.dim,'center','normal');
}

/* ---------- the trap page: the shelter itself ---------- */
function trayKinds(){const k=['bear','mine','gas'];if(G.traps.wire>0)k.push('wire');return k;}
function trayRects(){const x0=Math.max(PADL+268,VW*.4),ks=trayKinds(),w=Math.min(104,(VW-PADR-x0-8*(ks.length-1))/ks.length);return ks.map((k,i)=>({k,x:x0+i*(w+8),y:8,w,h:66}));}
function crateBox(x,y,w,h,dis){const Wd=Math.round(w),Hd=Math.round(h),key='crate'+(dis?'d':'')+'|'+Wd+'|'+Hd;let c=SFC.get(key);
  if(!c){c=makeCanvas((Wd+28)*2,(Hd+28)*2);withCtx(c,2,()=>{ctx.translate(14,14);btnSfc(Wd,Hd,srand(Wd*3+Hd),'crate',dis?'dis':'plain');});SFC.set(key,c);}ctx.drawImage(c,x-14,y-14,Wd+28,Hd+28);}
function renderTrapPage(tm){
  const S=sceneFor(G.town.inside),d=PG.drag,dt=d&&d.type==='trap'&&d.moved;
  ctx.drawImage(S.bg,0,0,VW,VH);
  if(dt){ctx.save();ctx.beginPath();const x0=PADL+ARR_W+8;ctx.moveTo(x0,LANE_T);ctx.lineTo(bxAt(LANE_T)-46,LANE_T);ctx.lineTo(bxAt(LANE_B)-46,LANE_B);ctx.lineTo(x0,LANE_B);ctx.closePath();
    ctx.fillStyle='rgba(255,236,190,.07)';ctx.fill();ctx.setLineDash([8,6]);ctx.strokeStyle='rgba(236,214,160,.55)';ctx.lineWidth=2;ctx.stroke();ctx.restore();}
  G.placed.forEach((t,i)=>{if(!(dt&&d.from==='placed'&&d.idx===i))drawTrap(t.k,t.x,t.y,SY(t.y),true);});
  const L=[];barricadeItems(L,G.town.barr,G.bar/G.town.barMax);staticDefenders(L,0);lanternItem(L,0);drawList(L);
  ctx.globalAlpha=.55;ctx.drawImage(S.lt,0,0,VW,VH);ctx.globalAlpha=1;lampGlow(0,1);
  paper(PADL,8,252,44);tape(PADL+30,9,34,-.3);PAPER=true;TS('LAY TRAPS',PADL+12,23,17,INK.txt,'left');T('Drag them onto the floor. Tap one to pick it up.',PADL+12,40,9.5,INK.dim,'left','normal');PAPER=false;
  for(const r of trayRects()){const n=trapLeft(r.k);crateBox(r.x,r.y,r.w,r.h,n<=0);ctx.globalAlpha=n>0?1:.45;drawTrap(r.k,r.x+r.w/2-8,r.y+44,1.25,true);ctx.globalAlpha=1;
    TS('x'+n,r.x+r.w-10,r.y+18,14,n>0?CREAM:'#b4aa94','right');T(TRAPS[r.k].n,r.x+r.w/2,r.y+r.h-10,9,n>0?'#efe4c8':'#b4aa94','center','normal');}
  btn(PADL,96,ARR_W,200,'ARMORY',()=>{PG.target=0;sfx('tap');},{kind:'tallL',vert:true,sz:14});
}

/* ---------- the whole screen: two pages side by side ---------- */
function renderPrep(tm,dt){
  btns=[];validateLoad();
  PG.x+=(PG.target*VW-PG.x)*Math.min(1,(dt||.016)*10);if(Math.abs(PG.x-PG.target*VW)<.6)PG.x=PG.target*VW;
  const d=PG.drag;if(d&&!d.moved&&Math.hypot(d.p.x-d.sx,d.p.y-d.sy)>7)d.moved=true;
  const o1=-PG.x,o2=VW-PG.x;
  if(o1>-VW){ctx.save();ctx.translate(o1,0);BTNOX=o1;renderArmory(tm);ctx.restore();}
  if(o2<VW){ctx.save();ctx.translate(o2,0);BTNOX=o2;renderTrapPage(tm);ctx.restore();}
  BTNOX=0;
  btn(VW-PADR-214,VH-48,214,42,'Begin the night',startNight,{sz:17,line:C.amber,kind:'sign'});
  if(d&&d.moved){const p=d.p;
    if(d.type==='wp'){drawGunSil(d.id,p.x+5,p.y-2,96,34,1,'#000',.35,-.1);drawGunFit(d.id,p.x,p.y-8,96,34,-.1);}
    else{const lx=p.x+PG.x-VW,ok=PG.target===1&&trapOk(lx,p.y),s=ok?SY(p.y):1.15;ell(p.x,p.y,17*s,5.5*s,0,ok?'rgba(130,200,90,.4)':'rgba(220,70,50,.4)');drawTrap(d.k,p.x,p.y,s,true);}}
  if(PG.bench)renderBench();
  if(PG.msg&&PG.msg.t>0){PG.msg.t-=dt||.016;paper(VW/2-200,VH-92,400,30,'#e2c9b0');T(fitText(PG.msg.s,384,12,'normal'),VW/2,VH-76,12,INK.red,'center','normal');}
  if(PG.info>=0){const c=G.crew[PG.info];if(!c)PG.info=-1;else{const pk=c.perks||[],h=96+pk.length*36,m=modalCard(330,h);
    TS(c.n.toUpperCase(),m.x+165,m.y+28,20,INK.txt,'center');
    pk.forEach((k,j)=>{T(PERKS[k].n,m.x+24,m.y+60+j*36,14,INK.red,'left','marker');T(PERKS[k].d,m.x+24,m.y+77+j*36,11,INK.txt,'left','normal');});
    T('tap anywhere to close',m.x+165,m.y+h-15,9.5,INK.dim,'center','normal');PAPER=false;}}
}
function prepDown(p){
  if(PG.bench){hitBtn(p);return;}
  if(PG.info>=0){PG.info=-1;sfx('tap');return;}
  if(hitBtn(p))return;
  if(!prepSettled())return;
  if(PG.target===0){const g=armGeom(),lx=p.x+PG.x;
    for(const s of socketRects(g))if(inR(lx,p.y,s)&&slotGet(s)){PG.drag={type:'wp',id:slotGet(s),from:{k:s.k,i:s.i},p,sx:p.x,sy:p.y,moved:false};return;}
    for(const t of rackTiles(g))if(inR(lx,p.y,t)){PG.drag={type:'wp',id:t.id,from:null,p,sx:p.x,sy:p.y,moved:false};return;}
    for(const c of g.cards)if(c.k==='crew'&&inR(lx,p.y,{x:c.x,y:g.cy,w:c.w,h:110})){PG.info=c.i;sfx('tap');return;}}
  else{const lx=p.x+PG.x-VW;
    for(let i=G.placed.length-1;i>=0;i--){const t=G.placed[i];if(Math.hypot(t.x-lx,t.y-8-p.y)<22){PG.drag={type:'trap',k:t.k,from:'placed',idx:i,p,sx:p.x,sy:p.y,moved:false};return;}}
    for(const r of trayRects())if(inR(lx,p.y,r)){if(trapLeft(r.k)>0)PG.drag={type:'trap',k:r.k,from:'tray',p,sx:p.x,sy:p.y,moved:false};else prepFlash(G.traps[r.k]?'All your '+TRAPS[r.k].n.toLowerCase()+'s are already down.':'No '+TRAPS[r.k].n.toLowerCase()+'s yet. Hardware stores and gas stations have them.');return;}}
}
function prepUp(p){
  const d=PG.drag;if(!d||d.p!==p)return;PG.drag=null;
  const moved=d.moved||Math.hypot(p.x-d.sx,p.y-d.sy)>7;
  if(d.type==='wp'){
    if(!moved){if(d.from||holderOf(d.id)){unassign(d.id);sfx('tap');}else{const s=firstFreeSlot(d.id);if(s){assignWeapon(d.id,s);sfx('reload');}else prepFlash(WEAPONS[d.id].give?'Everyone is armed. Drag it onto someone to swap.':'Only you can use the '+WEAPONS[d.id].n+'. Drag it onto one of your slots.');}return;}
    const g=armGeom(),lx=p.x+PG.x,s=socketRects(g).find(s=>inR(lx,p.y,s));
    if(s){if(canHold(d.id,s.k)){assignWeapon(d.id,s);sfx('reload');}else prepFlash('Only you can use the '+WEAPONS[d.id].n+'.');}
    else if(d.from){unassign(d.id);sfx('tap');}
    return;}
  const lx=p.x+PG.x-VW,ly=p.y;
  if(!moved){if(d.from==='placed'){G.placed.splice(d.idx,1);sfx('tap');}return;}
  if(d.from==='placed'){if(trapOk(lx,ly)){G.placed[d.idx].x=lx;G.placed[d.idx].y=ly;sfx('tap');}else{G.placed.splice(d.idx,1);sfx('tap');}}
  else if(trapOk(lx,ly))placeTrap(d.k,lx,ly);
}
