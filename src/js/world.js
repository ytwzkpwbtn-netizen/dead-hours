/* ---------- the county map: towns, dashed roads, choose where to go next ---------- */
let WMCACHE=null;
function openWorld(){if(G.ui)return;WM.key=false;G.sel=null;const r=outRoutes().filter(routeOk);if(r.length===1)G.sel=r[0].b;setState('world');sfx('tap');}
function wmGeom(){const cw=214,mx=PADL,my=46,mw=VW-PADL-PADR-cw-12,mh=VH-my-8;return{mx,my,mw,mh,cx:mx+mw+12,cw};}
function nodeXY(n,g){return{x:g.mx+34+n.x*(g.mw-68),y:g.my+26+n.y*(g.mh-52)};}
function wmBase(g){
  const r=srand(G.world.nodes.length*97+G.world.edges.length*13+(G.world.nodes[1]?Math.round(G.world.nodes[1].y*1000):0)),W=g.mw,H=g.mh;
  paperSfc(W,H,r,'#d8c9a5');
  ctx.save();jagRect(0,0,W,H,3,srand(5));ctx.clip();
  // coast on the far side: Harbor City sits on the water
  ctx.fillStyle='rgba(70,95,110,.22)';ctx.beginPath();ctx.moveTo(W-22,0);for(let y=0;y<=H;y+=12)ctx.lineTo(W-26+Math.sin(y*.09)*7+r()*3,y);ctx.lineTo(W,H);ctx.lineTo(W,0);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(50,70,85,.35)';ctx.lineWidth=.8;for(let y=6;y<H;y+=8){ctx.beginPath();ctx.moveTo(W-14+r()*4,y);ctx.lineTo(W-4,y+1);ctx.stroke();}
  // a river wandering across
  ctx.strokeStyle='rgba(60,85,105,.35)';ctx.lineWidth=3;ctx.beginPath();let x=W*(.25+r()*.2),y=0;ctx.moveTo(x,y);while(y<H){y+=14;x+=(r()-.5)*24+3;ctx.lineTo(x,y);}ctx.stroke();
  // hills and woods in ink
  ctx.strokeStyle='rgba(60,40,22,.32)';ctx.lineWidth=1;for(let i=0;i<26;i++){const hx=r()*W*.92,hy=r()*H,s=5+r()*7;ctx.beginPath();ctx.moveTo(hx-s,hy);ctx.quadraticCurveTo(hx,hy-s*1.2,hx+s,hy);ctx.stroke();}
  for(let i=0;i<9;i++){const fx=r()*W*.9,fy=r()*H;for(let k=0;k<7;k++){const tx=fx+r()*22-11,ty=fy+r()*14-7;ctx.fillStyle='rgba(50,60,30,.28)';ctx.beginPath();ctx.arc(tx,ty,2.2+r()*1.5,0,7);ctx.fill();}}
  ctx.restore();
  ctx.save();ctx.translate(26,30);ctx.strokeStyle='rgba(40,28,18,.6)';ctx.fillStyle='rgba(40,28,18,.6)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,11,0,7);ctx.stroke();ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(3.5,0);ctx.lineTo(-3.5,0);ctx.closePath();ctx.fill();ctx.font='8px '+F_STEN;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('N',0,-20);ctx.restore();
}
function dashedLine(a,b,w,col,dash){ctx.save();ctx.strokeStyle=col;ctx.lineWidth=w;ctx.lineCap='round';if(dash)ctx.setLineDash(dash);const mx=(a.x+b.x)/2,my=(a.y+b.y)/2+(a.y===b.y?6:0);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo(mx+(b.y-a.y)*.08,my-(b.x-a.x)*.04,b.x,b.y);ctx.stroke();ctx.restore();}
const WM={key:false};
const NODE_R={village:5,rural:7,town:9,city:9},DANG_W=['','Low','Medium','High'],LOOT_W=['','Basic','Fair','Good','Military','Best'];
function dangerOf(n){return nodeTagsVisible(n)?n.dang:BASE_DANG[n.layer];}
function renderWorld(){
  btns=[];drawTable();const g=wmGeom(),W=G.world;
  TS('THE ROAD TO HARBOR CITY',PADL+4,22,20,CREAM);
  T('Day '+G.day+' of '+DAYS_LIMIT,VW-PADR,22,11.5,'#c8bc9e','right','normal');
  const key=VW+'|'+FONTS_OK+'|'+W.nodes.length;
  if(!WMCACHE||WMCACHE.key!==key){const c=makeCanvas((g.mw+16)*2,(g.mh+16)*2);withCtx(c,2,()=>{ctx.translate(8,8);wmBase(g);});WMCACHE={key,c};}
  ctx.drawImage(WMCACHE.c,g.mx-8,g.my-8,g.mw+16,g.mh+16);
  tape(g.mx+8,g.my+2,40,-.6);tape(g.mx+g.mw-8,g.my+2,40,.6);tape(g.mx+8,g.my+g.mh-2,40,.6);tape(g.mx+g.mw-8,g.my+g.mh-2,40,-.6);
  const P=n=>nodeXY(n,g),here=W.nodes[G.at],outs=outRoutes(),reach=new Set(outs.map(e=>e.b));
  const bd={x:g.mx+4,y:g.my+4,w:g.mw-8,h:g.mh-8};
  const path=[];for(let i=1;i<G.visited.length;i++)path.push([G.visited[i-1],G.visited[i]]);
  const curve=(a,b)=>({a,b,c:{x:(a.x+b.x)/2+(b.y-a.y)*.08,y:(a.y+b.y)/2-(b.x-a.x)*.04}}),at=(q,t)=>({x:(1-t)*(1-t)*q.a.x+2*(1-t)*t*q.c.x+t*t*q.b.x,y:(1-t)*(1-t)*q.a.y+2*(1-t)*t*q.c.y+t*t*q.b.y});
  // roads
  for(const e of W.edges){const a=P(W.nodes[e.a]),b=P(W.nodes[e.b]),walked=path.some(p=>p[0]===e.a&&p[1]===e.b),opt=e.a===G.at,sel=opt&&G.sel===e.b;
    if(walked)dashedLine(a,b,3,'rgba(150,32,22,.85)');
    else if(opt)dashedLine(a,b,sel?3.4:2.4,routeOk(e)?'rgba(150,32,22,'+(sel?1:.8)+')':'rgba(150,32,22,.35)',[7,5]);
    else dashedLine(a,b,1.4,'rgba(40,28,18,.5)',[5,5]);}
  // each town: a cluster (badges above, skulls below) that the labels must keep clear of
  const info=new Map(),obs=[];
  for(const n of W.nodes){const p=P(n),nr=NODE_R[n.kind]||7,seen=nodeTagsVisible(n),tags=seen?n.tags:[],unk=!seen&&!n.final&&n.layer>here.layer,nb=tags.length+(unk?1:0),dg=dangerOf(n);
    const hw=Math.max(nr+4,nb*8+2,dg*5.5+2),top=nb?p.y-nr-17:p.y-nr-2,bot=dg?p.y+nr+14:p.y+nr+2;
    const I={n,p,nr,tags,unk,nb,dg,hw,rect:{x:p.x-hw,y:top,w:hw*2,h:bot-top,wt:8}};info.set(n.id,I);obs.push(I.rect);}
  const roadObs=[];for(const e of W.edges){const q=curve(P(W.nodes[e.a]),P(W.nodes[e.b]));for(let t=.1;t<=.9;t+=.1){const c=at(q,t);roadObs.push({x:c.x-5,y:c.y-4,w:10,h:8,wt:.35});}}
  // town names: the least overlapping spot around each cluster
  const names=[],order=[...W.nodes].sort((a,b)=>((b.id===G.at?3:reach.has(b.id)?2:0)-(a.id===G.at?3:reach.has(a.id)?2:0)));
  for(const n of order){const I=info.get(n.id),p=I.p;ctx.font='12px '+F_MARK;const tw=ctx.measureText(n.name).width,h=n.id===G.at?25:14;
    const R={x:p.x+I.hw+3,y:p.y-7,w:tw,h},Lf={x:p.x-I.hw-3-tw,y:p.y-7,w:tw,h},Bl={x:p.x-tw/2,y:I.rect.y+I.rect.h+1,w:tw,h},Ab={x:p.x-tw/2,y:I.rect.y-h-1,w:tw,h};
    const c=n.x>.78?[Lf,R,Bl,Ab]:[R,Lf,Bl,Ab];
    c.push({x:p.x+3,y:Bl.y,w:tw,h},{x:p.x-3-tw,y:Bl.y,w:tw,h},{x:p.x+3,y:Ab.y,w:tw,h},{x:p.x-3-tw,y:Ab.y,w:tw,h},{x:R.x,y:p.y-22,w:tw,h},{x:R.x,y:p.y+8,w:tw,h},{x:Lf.x,y:p.y-22,w:tw,h},{x:Lf.x,y:p.y+8,w:tw,h},{x:R.x+8,y:p.y-7,w:tw,h},{x:Lf.x-8,y:p.y-7,w:tw,h},{x:p.x-tw/2,y:Bl.y+12,w:tw,h},{x:p.x-tw/2,y:Ab.y-12,w:tw,h});
    const own=obs.indexOf(I.rect),others=obs.filter((o,i)=>i!==own).concat(roadObs,names.map(r=>Object.assign({},r,{wt:30})));
    const best=placeRect(c,others,bd);names.push({n,x:best.x,y:best.y,w:tw,h,tw});}
  // road tokens: a symbol and the days, slid along the road until clear
  const toks=[],eo=[...W.edges].sort((a,b)=>((b.a===G.at?1:0)-(a.a===G.at?1:0)));
  for(const e of eo){const q=curve(P(W.nodes[e.a]),P(W.nodes[e.b])),cands=[.5,.4,.6,.3,.7,.22,.78,.15,.85].map(t=>{const c=at(q,t);return{x:c.x-18,y:c.y-8,w:36,h:16};});
    const best=placeRect(cands,obs.concat(names.map(r=>Object.assign({},r,{wt:30})),toks.map(r=>Object.assign({},r,{wt:30}))),bd);toks.push({e,x:best.x,y:best.y,w:best.w,h:best.h});}
  WM.last={names,toks,obs,bd};
  // draw the towns
  for(const I of info.values()){const n=I.n,p=I.p,nr=I.nr,visited=G.visited.includes(n.id),isHere=n.id===G.at,can=reach.has(n.id);
    ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.arc(p.x+1.5,p.y+2,nr+.5,0,7);ctx.fill();
    ctx.fillStyle=visited?'#3a2a1c':'#e8dcc0';ctx.strokeStyle=INK.txt;ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(p.x,p.y,nr,0,7);ctx.fill();ctx.stroke();if(n.kind==='town'&&!visited){ctx.lineWidth=1;ctx.beginPath();ctx.arc(p.x,p.y,nr-3,0,7);ctx.stroke();}
    if(n.final){ctx.strokeStyle=INK.red;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(p.x,p.y-5);ctx.lineTo(p.x,p.y+5);ctx.moveTo(p.x-4,p.y-2);ctx.lineTo(p.x+4,p.y-2);ctx.arc(p.x,p.y+1,4,.3,Math.PI-.3);ctx.stroke();}
    else if(visited&&!isHere)markerTick(p.x,p.y,6,'#e8dcc0');
    const bx0=p.x-(I.nb-1)*8;I.tags.forEach((tg,k)=>tagBadge(tg,bx0+k*16,p.y-nr-9,6.5));
    if(I.unk){const x=bx0+I.tags.length*16;ctx.fillStyle='rgba(60,44,28,.55)';ctx.beginPath();ctx.arc(x,p.y-nr-9,6,0,7);ctx.fill();T('?',x,p.y-nr-8.5,9,'#efe4c8','center','marker');}
    if(I.dg)skulls(p.x,p.y+nr+8,I.dg,4.6,I.n.id===G.at||nodeTagsVisible(n)?'rgba(150,32,22,.92)':'rgba(120,60,40,.55)','#e8dcc0');
    if(isHere)markerCircle(p.x,p.y,14,13,INK.red,n.id*3+1);
    if(can&&G.sel===n.id)markerCircle(p.x,p.y,15,14,INK.red,n.id*5+2);
    if(can)btns.push({x:p.x-26,y:p.y-22,w:52,h:44,fn:()=>{G.sel=n.id;sfx('tap');}});}
  for(const nm of names){const n=nm.n,isHere=n.id===G.at,can=reach.has(n.id);T(n.name,nm.x,nm.y+7,12,isHere||can?INK.txt:'rgba(43,34,24,.7)','left','marker');if(isHere)T('you are here',nm.x+nm.tw/2,nm.y+20,9.5,INK.red,'center','normal');}
  for(const q of toks){const e=q.e,opt=e.a===G.at,d=roadDays(e),col=opt?INK.red:INK.txt;labelTape(q.x,q.y,q.w,q.h,e.a*7+e.b,opt?'rgba(236,214,150,.98)':'rgba(222,208,160,.85)');
    roadGlyph(e.type,q.x+10,q.y+8,.95,opt?'#8a2a1e':ROADCOL[e.type]);T(d+'d',q.x+q.w-9,q.y+8.5,10.5,col,'center','marker');
    if(opt&&routeOk(e))btns.push({x:q.x-4,y:q.y-4,w:q.w+8,h:q.h+8,fn:()=>{G.sel=e.b;sfx('tap');}});}
  // the route card
  const cx=g.cx,cw=g.cw;paper(cx,g.my,cw,g.mh);tape(cx+cw/2,g.my+2,44,.05);PAPER=true;
  const e=outs.find(x=>x.b===G.sel);
  if(!e){TS('WHERE NEXT?',cx+cw/2,g.my+30,17,INK.txt,'center');
    wrap('Tap a town joined to yours by a red road.',cw-30,11,'normal').forEach((l,k)=>T(l,cx+15,g.my+54+k*14,11,INK.dim,'left','normal'));
    outs.forEach((o,k)=>{const n=W.nodes[o.b],y=g.my+96+k*50,d=roadDays(o),cost=travelCost(d),ok=routeOk(o);
      ctx.fillStyle='rgba(70,48,24,.08)';ctx.fillRect(cx+10,y-14,cw-20,44);ctx.strokeStyle='rgba(60,40,20,.3)';ctx.lineWidth=1;ctx.strokeRect(cx+10,y-14,cw-20,44);
      roadGlyph(o.type,cx+24,y+1,1.1);T(fitText(n.name,cw-70,13,'marker'),cx+40,y,13,INK.txt,'left','marker');
      T(d+' day'+(d>1?'s':''),cx+40,y+17,10.5,INK.dim,'left','normal');icon('food',cx+cw-52,y+16,.7,ok?INK.dim:INK.red);T(String(cost),cx+cw-44,y+17,11,ok?INK.dim:INK.red,'left','marker');
      btns.push({x:cx+10,y:y-14,w:cw-20,h:44,fn:()=>{G.sel=o.b;sfx('tap');}});});}
  else{const n=W.nodes[e.b],days=roadDays(e),cost=travelCost(days),R=ROADS[e.type],seen=nodeTagsVisible(n),late=G.day+days>DAYS_LIMIT,short=G.food<cost,dg=dangerOf(n);
    TS(n.name.toUpperCase(),cx+cw/2,g.my+26,fitText(n.name.toUpperCase(),cw-20,17,'stencil')===n.name.toUpperCase()?17:14,INK.txt,'center');
    T(n.final?'The last boats leave from here.':'A '+townBlurb(n)+'.',cx+cw/2,g.my+44,10.5,INK.dim,'center','normal');
    const sec=(y,l)=>{T(l,cx+14,y,9,INK.dim,'left','normal');ctx.strokeStyle='rgba(60,40,20,.22)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx+14+ctx.measureText(l).width+8,y);ctx.lineTo(cx+cw-14,y);ctx.stroke();};
    let y=g.my+64;
    sec(y,'THE ROAD');roadGlyph(e.type,cx+24,y+16,1.15);T(R.n,cx+40,y+16,13,INK.txt,'left','marker');T(days+' day'+(days>1?'s':''),cx+cw-14,y+16,12,late?INK.red:INK.txt,'right','marker');
    if(e.type==='washed'){const ok=G.mats>=e.clear;T(ok?'you clear it with '+e.clear+' materials':'needs '+e.clear+' materials, or +1 day',cx+14,y+32,9.5,ok?INK.dim:INK.red,'left','normal');y+=14;}
    y+=46;sec(y,'FOOD NEEDED');icon('food',cx+24,y+15,1,short?INK.red:INK.txt);T(String(cost),cx+38,y+16,14,short?INK.red:INK.txt,'left','marker');T(short?'you only have '+G.food:late?'too late, day '+(G.day+days):'you have '+G.food,cx+cw-14,y+16,10.5,short||late?INK.red:INK.dim,'right','normal');
    y+=40;sec(y,'DANGER');skulls(cx+30,y+16,dg,5.6,dg>=3?'rgba(150,32,22,.95)':'rgba(120,52,34,.9)','#e8dcc0',3);T(seen?DANG_W[dg]:DANG_W[dg]+' (guess)',cx+cw-14,y+16,12,dg>=3?INK.red:INK.txt,'right','marker');
    y+=40;sec(y,'WHAT IS THERE');
    if(!seen){ctx.fillStyle='rgba(60,44,28,.55)';ctx.beginPath();ctx.arc(cx+24,y+16,6.5,0,7);ctx.fill();T('?',cx+24,y+16.5,10,'#efe4c8','center','marker');T('Not scouted yet',cx+38,y+16,11,INK.dim,'left','normal');y+=22;}
    else if(!n.tags.length){T('Nothing special',cx+14,y+16,11,INK.dim,'left','normal');y+=22;}
    else{n.tags.forEach((tg,k)=>{tagBadge(tg,cx+24,y+16+k*20,7);T(TAGS[tg].n,cx+38,y+15+k*20,11.5,INK.txt,'left','marker');});y+=n.tags.length*20+2;}
    y+=18;sec(y,'LOOT');lootPips(cx+22,y+16,n.tier,'rgba(110,70,22,.95)');T(LOOT_W[n.tier]||'',cx+cw-14,y+16,11.5,INK.txt,'right','marker');
    PAPER=false;const ok=routeOk(e);
    btn(cx+12,g.my+g.mh-58,cw-24,46,ok?'Set off':short?'Need '+(cost-G.food)+' more food':'Too late',()=>doTravel(e),{dis:!ok,line:C.amber,kind:'sign',sz:16,sub:ok?'leave '+G.town.n:''});}
  PAPER=false;
  btn(g.mx+10,g.my+g.mh-40,96,32,'Back',()=>{setState('day');},{sz:13,kind:'tag'});
  btn(g.mx+114,g.my+g.mh-40,64,32,'Key',()=>{WM.key=true;sfx('tap');},{sz:13,kind:'tag'});
  if(WM.key)renderKey();
}
function renderKey(){
  const w=470,h=282,m=modalCard(w,h);btns[btns.length-1].fn=()=>{WM.key=false;};
  TS('MAP KEY',m.x+w/2,m.y+24,19,INK.txt,'center');
  T('ROADS',m.x+20,m.y+48,10,INK.red,'left','marker');
  Object.keys(ROADS).forEach((k,i)=>{const y=m.y+68+i*30;roadGlyph(k,m.x+30,y,1.2);T(ROADS[k].n,m.x+52,y-1,12,INK.txt,'left','marker');T(ROADS[k].d,m.x+52,y+12,9.5,INK.dim,'left','normal');});
  T('TOWNS',m.x+250,m.y+48,10,INK.red,'left','marker');
  const tg=Object.keys(TAGS);tg.forEach((k,i)=>{const y=m.y+66+i*22;tagBadge(k,m.x+262,y,7);T(TAGS[k].n,m.x+278,y-1,11.5,INK.txt,'left','marker');T(fitText(TAGS[k].d,w-300,9,'normal'),m.x+278,y+10,9,INK.dim,'left','normal');});
  skulls(m.x+265,m.y+66+tg.length*22+8,3,5,'rgba(150,32,22,.95)','#e8dcc0');T('More skulls, bigger nights',m.x+288,m.y+66+tg.length*22+7,10,INK.dim,'left','normal');
  btn(m.x+w/2-50,m.y+h-44,100,34,'Close',()=>{WM.key=false;},{sz:13,kind:'tag'});
}
function nodeTagsVisible(n){if(G.visited.includes(n.id)||n.id===G.at||(G.revealed||[]).includes(n.id))return true;const here=G.world.nodes[G.at];return n.layer>here.layer&&n.layer-here.layer<=sight();}
function doTravel(e){
  if(!routeOk(e))return;const days=roadDays(e),cost=travelCost(days),from=G.town.n,node=G.world.nodes[e.b],lines=[];
  if(e.type==='washed'){if(G.mats>=e.clear){G.mats-=e.clear;lines.push('Cleared the washed-out road with '+e.clear+' materials.');}else lines.push('You could not clear the washed-out road. It cost a day.');}
  G.food-=cost;G.day+=days;G.at=node.id;G.visited.push(node.id);
  const prefab=G.kits.prefab>0;G.town=makeTown(node);G.bar=prefab?G.town.barMax:Math.round(G.town.barMax*rnd(.45,.7));if(prefab){G.kits.prefab--;}
  G.placed=[];G.tick=[];G.repairH=0;G.hunger=0;G.sel=null;G.phase='day';G.forts=[];G.fortPlan=[];G.lostHours=0;MAPCACHE=null;
  G.log=['Arrived in '+node.name+' after '+days+' day'+(days>1?'s':'')+' on the road.'];
  G.evq=[];queueRoadEvents(e.type,days);queueTownEvent();if(node.tags.includes('market'))G.evq.push('trader');if(node.tags.includes('haven'))G.evq.push('recruit');
  lines.unshift(days+' day'+(days>1?'s':'')+' on the '+ROADS[e.type].n.toLowerCase()+' from '+from+'.','The group ate '+cost+' food on the way.');
  lines.push('Shelter: '+INT[node.inside].where+'.',prefab?'The prefab barricade goes up: '+G.bar+' / '+G.town.barMax+'.':'The barricade is only half built: '+G.bar+' / '+G.town.barMax+'.');
  if(node.boss&&!node.final)lines.push('A boss lair is here: '+BOSS_OF[node.boss].n+'.');
  G.arrive={lines};setState('day');sfx('door');persist();
}
