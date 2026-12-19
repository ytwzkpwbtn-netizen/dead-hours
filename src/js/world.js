/* ---------- the county map: towns, dashed roads, choose where to go next ---------- */
let WMCACHE=null;
function openWorld(){if(G.ui)return;G.sel=null;const r=outRoutes().filter(routeOk);if(r.length===1)G.sel=r[0].b;setState('world');sfx('tap');}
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
function renderWorld(){
  btns=[];drawTable();const g=wmGeom(),W=G.world;
  TS('THE ROAD TO HARBOR CITY',PADL+4,22,20,CREAM);
  T('Day '+G.day+' of '+DAYS_LIMIT+'   ·   food '+G.food+'   ·   group of '+partySize(),VW-PADR,22,11,'#c8bc9e','right','normal');
  const key=VW+'|'+FONTS_OK+'|'+W.nodes.length;
  if(!WMCACHE||WMCACHE.key!==key){const c=makeCanvas((g.mw+16)*2,(g.mh+16)*2);withCtx(c,2,()=>{ctx.translate(8,8);wmBase(g);});WMCACHE={key,c};}
  ctx.drawImage(WMCACHE.c,g.mx-8,g.my-8,g.mw+16,g.mh+16);
  tape(g.mx+8,g.my+2,40,-.6);tape(g.mx+g.mw-8,g.my+2,40,.6);tape(g.mx+8,g.my+g.mh-2,40,.6);tape(g.mx+g.mw-8,g.my+g.mh-2,40,-.6);
  const P=n=>nodeXY(n,g),here=W.nodes[G.at],outs=outRoutes(),reach=new Set(outs.map(e=>e.b));
  const path=[];for(let i=1;i<G.visited.length;i++)path.push([G.visited[i-1],G.visited[i]]);
  const rl=[],names=[],ov=(r,s)=>r.x<s.x+s.w&&s.x<r.x+r.w&&r.y<s.y+s.h&&s.y<r.y+r.h;
  const curve=(a,b)=>({a,b,c:{x:(a.x+b.x)/2+(b.y-a.y)*.08,y:(a.y+b.y)/2-(b.x-a.x)*.04}}),at=(q,t)=>({x:(1-t)*(1-t)*q.a.x+2*(1-t)*t*q.c.x+t*t*q.b.x,y:(1-t)*(1-t)*q.a.y+2*(1-t)*t*q.c.y+t*t*q.b.y});
  for(const e of W.edges){const a=P(W.nodes[e.a]),b=P(W.nodes[e.b]),walked=path.some(p=>p[0]===e.a&&p[1]===e.b),opt=e.a===G.at,sel=opt&&G.sel===e.b;
    if(walked)dashedLine(a,b,3,'rgba(150,32,22,.85)');
    else if(opt)dashedLine(a,b,sel?3:2.2,routeOk(e)?'rgba(150,32,22,'+(sel?1:.8)+')':'rgba(150,32,22,.35)',[7,5]);
    else dashedLine(a,b,1.4,'rgba(40,28,18,.55)',[5,5]);}
  for(const n of W.nodes){const p=P(n),isHere=n.id===G.at;ctx.font='12px '+F_MARK;const tw=ctx.measureText(n.name).width,lx=clamp(p.x-tw/2,g.mx+8,g.mx+g.mw-tw-10),hh=isHere?26:14;
    names.push({n,p,tw,x:lx,y:n.y>.82?p.y-27-(isHere?13:0):p.y+13,w:tw,h:hh});}
  for(const n of W.nodes)names.push({x:P(n).x-10,y:P(n).y-10,w:20,h:20,dot:1});
  for(const e of W.edges){const q=curve(P(W.nodes[e.a]),P(W.nodes[e.b]));let best=null;
    for(const t of[.5,.38,.62,.28,.72]){const c=at(q,t),r={e,opt:e.a===G.at,x:c.x-23,y:c.y-8,w:46,h:15};if(!names.some(s=>ov(r,s))&&!rl.some(s=>ov(r,s))){best=r;break;}if(!best)best=r;}
    rl.push(best);}
  for(const nm of names){if(nm.dot)continue;const n=nm.n,p=nm.p,visited=G.visited.includes(n.id),isHere=n.id===G.at,can=reach.has(n.id);
    const nr={village:5,rural:7,town:9,city:9}[n.kind]||7;ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.arc(p.x+1.5,p.y+2,nr+.5,0,7);ctx.fill();
    ctx.fillStyle=visited?'#3a2a1c':'#e8dcc0';ctx.strokeStyle=INK.txt;ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(p.x,p.y,nr,0,7);ctx.fill();ctx.stroke();if(n.kind==='town'&&!visited){ctx.lineWidth=1;ctx.beginPath();ctx.arc(p.x,p.y,nr-3,0,7);ctx.stroke();}
    if(n.final){ctx.strokeStyle=INK.red;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(p.x,p.y-5);ctx.lineTo(p.x,p.y+5);ctx.moveTo(p.x-4,p.y-2);ctx.lineTo(p.x+4,p.y-2);ctx.arc(p.x,p.y+1,4,.3,Math.PI-.3);ctx.stroke();}
    else if(visited&&!isHere)markerTick(p.x,p.y,6,'#e8dcc0');
    {const seen=nodeTagsVisible(n);let bx=p.x+nr+6;
      if(seen)n.tags.forEach(tg=>{ell(bx,p.y-nr-1,5.5,5.5,0,tg==='lair'?'rgba(150,32,22,.9)':'rgba(40,28,18,.85)');T(TAGS[tg].l,bx,p.y-nr-.5,8,'#f0e4c8','center','stencil');bx+=12;});
      else if(!n.final&&n.layer>G.world.nodes[G.at].layer)T('?',bx,p.y-nr-1,10,'rgba(43,34,24,.7)','center','marker');
      for(let k=0;k<n.dang;k++){ctx.fillStyle='rgba(150,32,22,.85)';ctx.beginPath();ctx.moveTo(p.x+nr+4+k*5,p.y+3);ctx.lineTo(p.x+nr+6.5+k*5,p.y+7);ctx.lineTo(p.x+nr+4+k*5,p.y+11);ctx.lineTo(p.x+nr+1.5+k*5,p.y+7);ctx.closePath();ctx.fill();}}
    if(isHere)markerCircle(p.x,p.y,14,13,INK.red,n.id*3+1);
    if(can&&G.sel===n.id)markerCircle(p.x,p.y,15,14,INK.red,n.id*5+2);
    T(n.name,nm.x,nm.y+7,12,isHere||can?INK.txt:'rgba(43,34,24,.7)','left','marker');
    if(isHere)T('you are here',nm.x+nm.tw/2,nm.y+20,9.5,INK.red,'center','normal');
    if(can)btns.push({x:p.x-26,y:p.y-22,w:52,h:44,fn:()=>{G.sel=n.id;sfx('tap');}});}
  for(const q of rl){labelTape(q.x,q.y,q.w,q.h,q.e.a*7+q.e.b,q.opt?'rgba(236,214,150,.98)':'rgba(222,208,160,.85)');T(q.e.days+'d '+ROADS[q.e.type].s,q.x+23,q.y+8,9.5,q.opt?INK.red:INK.txt,'center','marker');}
  // the route card
  const cx=g.cx,cw=g.cw;paper(cx,g.my,cw,g.mh);tape(cx+cw/2,g.my+2,44,.05);PAPER=true;
  const e=outs.find(x=>x.b===G.sel);
  if(!e){TS('WHERE NEXT?',cx+cw/2,g.my+30,17,INK.txt,'center');
    wrap('Tap a town joined to yours by a red road. Longer roads take more days, and the group eats every day on the road.',cw-30,11,'normal').forEach((l,k)=>T(l,cx+15,g.my+56+k*14,11,INK.dim,'left','normal'));
    outs.forEach((o,k)=>{const n=W.nodes[o.b],y=g.my+140+k*26,d=roadDays(o);T(n.name,cx+15,y,12,INK.txt,'left','marker');T(d+'d, '+travelCost(d)+' food',cx+cw-15,y,11,routeOk(o)?INK.dim:INK.red,'right','normal');});}
  else{const n=W.nodes[e.b],days=roadDays(e),cost=travelCost(days),R=ROADS[e.type],seen=nodeTagsVisible(n),late=G.day+days>DAYS_LIMIT,clearNote=e.type==='washed'?(G.mats>=e.clear?'clears for '+e.clear+' mats':'needs '+e.clear+' mats or +1 day'):'';
    TS(n.name.toUpperCase(),cx+cw/2,g.my+28,fitText(n.name.toUpperCase(),cw-20,17,'stencil')===n.name.toUpperCase()?17:14,INK.txt,'center');
    T(n.final?'The last boats leave from here.':'A '+townBlurb(n)+'.',cx+cw/2,g.my+48,11,INK.dim,'center','normal');
    const dg='!'.repeat(n.dang)+'.'.repeat(3-n.dang);
    const rows=[['Road',R.n+', '+days+'d',INK.txt],['Road note',clearNote||R.d,e.type==='washed'&&G.mats<e.clear?INK.red:INK.txt],['Food needed',cost+' (have '+G.food+')',G.food<cost?INK.red:INK.txt],['Arrive',(late?'too late, ':'')+'day '+(G.day+days),late?INK.red:INK.txt],
      ['Danger',dg,n.dang>=3?INK.red:INK.txt],['Tags',seen?(n.tags.length?n.tags.map(t=>TAGS[t].n).join(', '):'none'):'unknown yet',INK.txt],['Shelter',INT[n.inside].where.replace(/^(a|an|the) /,''),INK.txt],['Barricade',n.bar+' HP',INK.txt],['Weapons',['','basic','fair','good','military','best'][n.tier],INK.txt]];
    rows.forEach((r,k)=>{T(r[0],cx+14,g.my+70+k*19,10,INK.dim,'left','normal');T(fitText(r[1],cw-84,11.5,'marker'),cx+cw-14,g.my+70+k*19,11.5,r[2],'right','marker');});
    PAPER=false;const ok=routeOk(e);
    btn(cx+12,g.my+g.mh-58,cw-24,46,ok?'Set off':G.food<cost?'Need '+(cost-G.food)+' more food':'Too late',()=>doTravel(e),{dis:!ok,line:C.amber,kind:'sign',sz:16,sub:ok?'leave '+G.town.n:''});}
  PAPER=false;
  btn(g.mx+10,g.my+g.mh-40,96,32,'Back',()=>{setState('day');},{sz:13,kind:'tag'});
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
