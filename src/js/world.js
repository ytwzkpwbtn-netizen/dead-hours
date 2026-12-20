/* ---------- the county map: towns, dashed roads, choose where to go next ---------- */
let WMCACHE=null;
function openWorld(){if(G.ui)return;WM.key=false;G.sel=null;const r=outRoutes().filter(routeOk);if(r.length===1)G.sel=r[0].b;setState('world');sfx('tap');}
function wmGeom(){const mx=PADL,my=40,mw=VW-PADL-PADR,mh=VH-my-6;return{mx,my,mw,mh};}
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
const WM={key:false,cardIx:0,lastSel:null};
const NODE_R={village:5,rural:7,town:9,city:9},DANG_W=['','Low','Medium','High'],LOOT_W=['','Poor','Fair','Good','Great','Best'];
function dangerOf(n){return nodeTagsVisible(n)?n.dang:BASE_DANG[n.layer];}
function renderWorld(){
  btns=[];drawTable();const g=wmGeom(),W=G.world;
  btns.push({x:g.mx,y:g.my,w:g.mw,h:g.mh,fn:()=>{if(G.sel!==null&&G.sel!==undefined){G.sel=null;sfx('tap');}}});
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
  // header board
  board(-8,-4,VW+16,g.my-1,'dark');TS('THE ROAD TO HARBOR CITY',PADL+6,22,19,CREAM);
  {const x=VW-PADR-6;T('Day '+G.day+' of '+DAYS_LIMIT,x,15,12,'#d8ccb0','right','normal');icon('food',x-70,29,.8,'#cfc4a8');T(String(G.food),x-60,29,12,G.food<eatersOn(G.day+1)*2?'#d06a50':CREAM,'left','marker');icon('surv',x-26,29,.8,'#cfc4a8');T(String(partySize()),x-16,29,12,CREAM,'left','marker');}
  WM.card=null;
  // the trip card: opens beside the chosen town, wherever it covers the least
  const e=outs.find(x=>x.b===G.sel);
  if(!e){if(outs.length&&!G.ui){const hw=300;paper(g.mx+g.mw/2-hw/2,g.my+g.mh-36,hw,26);PAPER=true;T('Tap a town on a red road to plan your trip',g.mx+g.mw/2,g.my+g.mh-22,11.5,INK.txt,'center','normal');PAPER=false;}}
  else{
    const n=W.nodes[e.b],I=info.get(n.id),days=roadDays(e),cost=travelCost(days),R=ROADS[e.type],seen=nodeTagsVisible(n),late=G.day+days>DAYS_LIMIT,short=G.food<cost,dg=dangerOf(n);
    const cw=262,pad=13,colW=(cw-2*pad-10)/2+8,mt=sz=>{ctx.font=sz+'px '+F_MARK;};
    const tl=n.final?[]:seen?n.tags.map(t=>({t,s:TAGS[t].n})):[];let rows=1,tx=0;const tpos=tl.map(o=>{mt(10.5);const wd=15+ctx.measureText(o.s).width+9;if(tx+wd>cw-2*pad&&tx>0){rows++;tx=0;}const p={x:tx,r:rows-1};tx+=wd;return p;});
    const wash=e.type==='washed'?13:0,extra=n.final||!seen||tl.length?1:0,ch=36+34+wash+24+(extra?rows*19+4:0)+50;
    const near=I.rect,gx=I.p.x,gy=I.p.y,Y0=g.my+4,Y1=g.my+g.mh-ch-4,cyc=y=>clamp(y,Y0,Math.max(Y0,Y1));
    const cands=[{x:near.x+near.w+14,y:cyc(gy-ch/2)},{x:near.x-cw-14,y:cyc(gy-ch/2)},{x:gx-cw/2,y:cyc(near.y-ch-8)},{x:gx-cw/2,y:cyc(near.y+near.h+8)}];
    const grid=[];for(let ix=0;ix<9;ix++)for(let iy=0;iy<4;iy++)grid.push({x:g.mx+8+ix*(g.mw-cw-16)/8,y:Y0+iy*Math.max(0,(Y1-Y0))/3});
    grid.sort((a,b)=>Math.hypot(a.x+cw/2-gx,a.y+ch/2-gy)-Math.hypot(b.x+cw/2-gx,b.y+ch/2-gy));
    const hereI=info.get(G.at),cobs=obs.map(o=>Object.assign({},o,{wt:40})).concat(names.map(r=>Object.assign({},r,{wt:22})),toks.map(r=>Object.assign({},r,{wt:9})),
      [Object.assign({},near,{wt:6000}),Object.assign({},hereI.rect,{wt:4000}),{x:g.mx,y:g.my+g.mh-44,w:190,h:44,wt:200}],
      names.filter(m=>m.n.id===n.id||m.n.id===G.at||m.n.final).map(r=>Object.assign({},r,{wt:6000})),W.nodes.filter(m=>m.final&&m.id!==n.id).map(m=>Object.assign({},info.get(m.id).rect,{wt:3000})),toks.filter(q=>q.e===e).map(r=>Object.assign({},r,{wt:6000})));
    if(WM.lastSel!==G.sel){WM.lastSel=G.sel;WM.cardIx=0;}
    const ranked=[];for(const r of placeRank(cands.concat(grid).map(c=>({x:c.x,y:c.y,w:cw,h:ch})),cobs,{x:g.mx+4,y:g.my+4,w:g.mw-8,h:g.mh-8},6)){if(!ranked.some(q=>Math.abs(q.c.x-r.c.x)<60&&Math.abs(q.c.y-r.c.y)<60))ranked.push(r);if(ranked.length>=4)break;}
    const pos=ranked[(WM.cardIx||0)%ranked.length].c,cx=pos.x,cy0=pos.y;WM.card={x:cx,y:cy0,w:cw,h:ch};btns.push({over:true,x:cx,y:cy0,w:cw,h:ch,fn:()=>{WM.cardIx=((WM.cardIx||0)+1)%ranked.length;sfx('tap');}});
    paper(cx,cy0,cw,ch);tape(cx+cw/2,cy0+2,40,.05);PAPER=true;
    if(ranked.length>1)T('tap card to move',cx+cw-10,cy0+ch-9,8,INK.dim,'right','normal');
    const nm=n.name.toUpperCase(),big=fitText(nm,cw-2*pad,16,'stencil')===nm;TS(nm,cx+cw/2,cy0+22,big?16:13,INK.txt,'center');
    const xL=cx+pad,xR=cx+pad+colW+8;let y=cy0+34;
    ctx.strokeStyle='rgba(60,40,20,.22)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx+pad,y-4);ctx.lineTo(cx+cw-pad,y-4);ctx.stroke();
    roadGlyph(e.type,xL+9,y+13,1.05);T(fitText(R.n,colW-22,11.5,'marker'),xL+22,y+9,11.5,INK.txt,'left','marker');T(days+' day'+(days>1?'s':''),xL+22,y+23,10.5,late?INK.red:INK.dim,'left','marker');
    icon('food',xR+9,y+13,.9,short?INK.red:INK.txt);T(cost+' food',xR+22,y+9,11.5,short?INK.red:INK.txt,'left','marker');T(late?'too late':'you have '+G.food,xR+22,y+23,10,short||late?INK.red:INK.dim,'left','normal');
    if(wash){const ok=G.mats>=e.clear;T(ok?'clears for '+e.clear+' materials':'needs '+e.clear+' materials, or +1 day',xL,y+37,9,ok?INK.dim:INK.red,'left','normal');y+=wash;}
    y+=36;skulls(xL+12,y+10,dg,4.8,dg>=3?'rgba(150,32,22,.95)':'rgba(120,52,34,.9)','#e8dcc0',3);T(DANG_W[dg]+(seen?'':' (guess)'),xL+36,y+10,11,dg>=3?INK.red:INK.txt,'left','marker');
    lootPips(xR+5,y+10,n.tier,'rgba(110,70,22,.95)');T((LOOT_W[n.tier]||'')+' loot',xR+56,y+10,11,INK.txt,'left','marker');
    if(extra){y+=24;
      if(n.final)T('The last boats leave from here',xL,y+9,10,INK.dim,'left','normal');
      else if(!seen){ctx.fillStyle='rgba(60,44,28,.55)';ctx.beginPath();ctx.arc(xL+7,y+9,6,0,7);ctx.fill();T('?',xL+7,y+9.5,9.5,'#efe4c8','center','marker');T('Not scouted yet',xL+19,y+9,10,INK.dim,'left','normal');}
      else tl.forEach((o,k)=>{const p=tpos[k];tagBadge(o.t,xL+p.x+7,y+9+p.r*19,6.5);T(o.s,xL+p.x+18,y+8+p.r*19,10.5,INK.txt,'left','marker');});}
    PAPER=false;const ok=routeOk(e);
    btn(cx+10,cy0+ch-46,cw-20,38,ok?'Set off':short?'Need '+(cost-G.food)+' more food':'Too late',()=>doTravel(e),{dis:!ok,line:C.amber,kind:'sign',sz:14,sub:ok?'leave '+G.town.n:''});
  }
  PAPER=false;
  btn(g.mx+10,g.my+g.mh-40,96,32,'Back',()=>{setState('day');},{sz:13,kind:'tag'});
  btn(g.mx+114,g.my+g.mh-40,64,32,'Key',()=>{WM.key=true;sfx('tap');},{sz:13,kind:'tag'});
  if(WM.key)renderKey();
}
function renderKey(){
  btns.length=0;const w=470,h=282,m=modalCard(w,h);btns[btns.length-1].fn=()=>{WM.key=false;};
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
