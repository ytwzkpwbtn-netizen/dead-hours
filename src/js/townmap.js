/* ---------- town map: a generated street layout with buildings on lots along the roads ---------- */
const MH=340;
function mapArea(){const panelW=196,px=VW-PADR-panelW,mw=px-12-PADL;return{x:PADL,y:54,w:mw,h:VH-60};}
function mapW(){const A=mapArea();return clamp(MH*A.w/A.h,430,680);}
// footprint [along the road, depth], setback from the kerb (parking, front yards)
const FOOT={house:[34,26],apt:[50,38],corner:[40,30],mart:[80,50],bank:[44,34],gun:[40,30],police:[60,44],army:[66,46],gas:[62,40],clinic:[52,38]};
const SETBACK={house:10,apt:8,corner:16,mart:30,bank:12,gun:10,police:16,army:12,gas:8,clinic:12};
const ROOF={house:['#5a4b43','#4b4846','#63574b','#47423d','#584038'],apt:['#56595b','#5a5550'],corner:['#5d5a53'],mart:['#5f625e'],bank:['#5e6064'],gun:['#4f4a45'],police:['#4f555a'],army:['#4f533f'],gas:['#5a5650'],clinic:['#636765']};
const HINT={'$':'Shops like this often hold supplies.',gun:'A likely spot for weapons and traps.',gas:'Fuel, supplies, maybe traps.','':'Homes and clinics are where survivors turn up.'};
function srand(s){s=Math.abs(s|0)%2147483646+1;return()=>(s=s*16807%2147483647)/2147483647;}
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0;}
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1,t=clamp(((px-ax)*dx+(py-ay)*dy)/l,0,1);return Math.hypot(px-ax-dx*t,py-ay-dy*t);}
function lineDist(px,py,pts){let d=1e9;for(let i=0;i<pts.length-1;i++)d=Math.min(d,segDist(px,py,pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1]));return d;}
function obbPts(b,pad){const c=Math.cos(b.a),s=Math.sin(b.a),hw=b.w/2+pad,hh=b.h/2+pad;return[[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh],[0,-hh],[0,hh],[-hw,0],[hw,0],[0,0]].map(([x,y])=>[b.x+x*c-y*s,b.y+x*s+y*c]);}
function obbHit(A,B,pad){const ca=obbPts(A,pad).slice(0,4),cb=obbPts(B,0).slice(0,4);
  for(const R of[A,B])for(const ax of[[Math.cos(R.a),Math.sin(R.a)],[-Math.sin(R.a),Math.cos(R.a)]]){let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;
    for(const p of ca){const d=p[0]*ax[0]+p[1]*ax[1];if(d<a0)a0=d;if(d>a1)a1=d;}for(const p of cb){const d=p[0]*ax[0]+p[1]*ax[1];if(d<b0)b0=d;if(d>b1)b1=d;}if(a1<b0||b1<a0)return false;}
  return true;}

function genTownMap(t){
  const MW=Math.round(mapW()),r=srand(hashStr(t.n)+t.stage*131),harbor=t.inside==='terminal',yMax=harbor?272:MH,roads=[];
  const my=yMax*(.4+r()*.18),ph=r()*6,amp=8+r()*14,main=[];
  for(let x=-30;x<=MW+30;x+=30)main.push([x,my+Math.sin(x/160+ph)*amp]);
  roads.push({pts:main,w:18,main:true});
  const nx=2+(r()<.6?1:0);
  for(let i=0;i<nx;i++){
    const x0=MW*(i+1)/(nx+1)+(r()-.5)*50,tilt=(r()-.5)*60,y0=-30,y1=yMax+(harbor?-4:30);let pts=[];
    for(let y=y0;y<=y1;y+=34){const f=(y-y0)/(y1-y0);pts.push([x0+tilt*(f-.5)+Math.sin(y/90+i*2)*6,y]);}
    if(r()<.35){const top=r()<.5,cut=pts.filter(p=>top?p[1]<=my+12:p[1]>=my-12);if(cut.length>2)pts=cut;}   // T junction
    roads.push({pts,w:14});
  }
  for(let k=0;k<(r()<.5?2:1);k++){   // winding lanes off the cross streets
    const cr=roads[1+Math.floor(r()*nx)],p0=cr.pts[Math.floor(cr.pts.length*(.15+r()*.7))],pts=[p0.slice()];
    let x=p0[0],y=p0[1],a=r()<.5?0:Math.PI;a+=(r()-.5)*.6;
    for(let d=0;d<100+r()*90;d+=16){a+=(r()-.5)*.45;x+=Math.cos(a)*16;y+=Math.sin(a)*16;pts.push([x,y]);}
    roads.push({pts,w:10,lane:true});
  }
  let creek=null;
  if(!harbor&&r()<.5){const fromTop=r()<.5,pts=[];let x=fromTop?MW*(.15+r()*.7):-20,y=fromTop?-20:MH*(.2+r()*.6),a=fromTop?Math.PI/2:0;
    for(let d=0;d<760;d+=20){a+=(r()-.5)*.5;x+=Math.cos(a)*20;y+=Math.sin(a)*20;pts.push([x,y]);if(x>MW+30||y>MH+30)break;}creek={pts,w:13};}
  const blockers=roads.map(rd=>({pts:rd.pts,w:rd.w})).concat(creek?[{pts:creek.pts,w:creek.w+6}]:[]);
  // candidate lots along both sides of every road
  const slots=[];
  for(const rd of roads)for(let i=0;i<rd.pts.length-1;i++){const a=rd.pts[i],b=rd.pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),ang=Math.atan2(b[1]-a[1],b[0]-a[0]);
    for(let d=0;d<L;d+=12)for(const sd of[-1,1])slots.push({px:a[0]+(b[0]-a[0])*d/L,py:a[1]+(b[1]-a[1])*d/L,ang,sd,rw:rd.w,main:!!rd.main,lane:!!rd.lane,j:r()});}
  const placed=[],bld=[];
  const fits=c=>{if(c.x<Math.max(c.w,c.h)/2+4||c.x>MW-Math.max(c.w,c.h)/2-4||c.y<Math.max(c.w,c.h)/2+2||c.y>yMax-Math.max(c.w,c.h)/2-2)return false;
    for(const p of placed)if(obbHit(c,p,c.pad))return false;
    for(const q of obbPts(c,2))for(const bl of blockers)if(lineDist(q[0],q[1],bl.pts)<bl.w/2+1.5)return false;return true;};
  const order=t.bs.map((b,i)=>i).sort((i,j)=>FOOT[t.bs[j].type][0]*FOOT[t.bs[j].type][1]-FOOT[t.bs[i].type][0]*FOOT[t.bs[i].type][1]);
  for(const i of order){
    const tp=t.bs[i].type,F=FOOT[tp],sb=SETBACK[tp],shop=!!BT[tp].hint||tp==='police'||tp==='clinic'||tp==='army';
    const scored=slots.map(s=>({s,sc:(shop?(s.main?40:0):(s.main?-12:14))+(s.lane&&tp==='house'?18:0)+s.j*14-Math.abs(s.px-MW/2)*.015})).sort((a,b)=>b.sc-a.sc);
    let got=null;
    for(const {s} of scored){const nx=-Math.sin(s.ang)*s.sd,ny=Math.cos(s.ang)*s.sd,off=s.rw/2+3+sb+F[1]/2;
      const c={x:s.px+nx*off,y:s.py+ny*off,w:F[0],h:F[1],a:s.ang,fy:-s.sd,sb,pad:tp==='house'?7:8};
      if(fits(c)){got=c;break;}}
    if(!got)for(let k=0;k<600&&!got;k++){const c={x:rnd(40,MW-40),y:rnd(30,yMax-30),w:F[0]*.85,h:F[1]*.85,a:(r()-.5)*.4,fy:1,sb:4,pad:5};if(fits(c))got=c;}
    if(!got)got={x:MW/2,y:yMax/2,w:F[0]*.7,h:F[1]*.7,a:0,fy:1,sb:2,pad:0};
    placed.push(got);bld[i]=got;
  }
  return{w:MW,roads,creek,harbor,yMax,bld,seed:hashStr(t.n)};
}
function townMap(t){if(!t.map||!t.map.w||!t.map.bld||t.map.bld.length!==t.bs.length)t.map=genTownMap(t);return t.map;}

/* ---------- map drawing (map units; caller sets the transform) ---------- */
function roadPath(pts){ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);}
function acUnit(x,y){ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(x+1.5,y+1.5,9,7);ctx.fillStyle='#8a8d8c';ctx.fillRect(x,y,9,7);ctx.beginPath();ctx.arc(x+4.5,y+3.5,2.3,0,7);ctx.fillStyle='#3a3c3d';ctx.fill();}
function tree(x,y,rad){ell(x+2.5,y+3.5,rad,rad*.9,0,'rgba(0,0,0,.35)');const g=ctx.createRadialGradient(x-rad*.3,y-rad*.3,1,x,y,rad);g.addColorStop(0,'#4b5839');g.addColorStop(1,'#242e1f');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,rad,0,7);ctx.fill();}
function lotPart(b,B,r){   // yard / parking / forecourt, in the building's rotated frame
  const w=B.w,h=B.h,fy=B.fy,sb=B.sb;
  if(b.type==='house'||b.type==='apt'){ctx.fillStyle='#434c36';ctx.fillRect(-w/2-7,-h/2-7,w+14,h+14);ctx.strokeStyle='rgba(160,150,128,.35)';ctx.lineWidth=.8;ctx.strokeRect(-w/2-7,-h/2-7,w+14,h+14);
    ctx.fillStyle='#4a4945';const dx=(r()<.5?-1:1)*w*.28;ctx.fillRect(dx-4,fy>0?h/2:-h/2-sb-4,8,sb+4);}
  else{ctx.fillStyle='#46453f';const y0=fy>0?h/2:-h/2-sb-3;ctx.fillRect(-w/2-2,y0,w+4,sb+3);
    if(sb>=12){ctx.strokeStyle='rgba(210,205,190,.28)';ctx.lineWidth=.8;ctx.beginPath();for(let x=-w/2+5;x<w/2;x+=9){ctx.moveTo(x,y0+(fy>0?3:sb-9));ctx.lineTo(x,y0+(fy>0?9:sb-3));}ctx.stroke();}}
}
function drawRoof(b,B,r){
  const t=b.type,w=B.w,h=B.h,base=ROOF[t][Math.floor(r()*ROOF[t].length)];
  if(t==='house'){
    ctx.fillStyle=shade(base,14);ctx.fillRect(-w/2,-h/2,w,h/2);ctx.fillStyle=shade(base,-16);ctx.fillRect(-w/2,0,w,h/2);
    ctx.strokeStyle='rgba(0,0,0,.16)';ctx.lineWidth=.7;ctx.beginPath();for(let y=-h/2+3.5;y<h/2;y+=3.5){ctx.moveTo(-w/2,y);ctx.lineTo(w/2,y);}ctx.stroke();
    ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(-w/2,-.7,w,1.4);ctx.fillStyle='#463a33';ctx.fillRect(w*.2,-h/2+3,5,6);
  }else if(t==='gas'){
    ctx.fillStyle='#8a8880';ctx.fillRect(-w/2,-h/2,w*.62,h);ctx.fillStyle='rgba(0,0,0,.12)';ctx.fillRect(-w/2,0,w*.62,h/2);ctx.fillStyle='#6a3a2e';ctx.fillRect(-w/2,-h/2,w*.62,2.5);
    ctx.fillStyle=shade(base,6);ctx.fillRect(w*.16,-h*.3,w*.34,h*.6);acUnit(w*.22,-h*.18);
  }else{
    ctx.fillStyle=base;ctx.fillRect(-w/2,-h/2,w,h);ctx.strokeStyle=shade(base,22);ctx.lineWidth=2;ctx.strokeRect(-w/2+1.5,-h/2+1.5,w-3,h-3);
    for(let k=0;k<w*h/40;k++){ctx.fillStyle=k%2?'rgba(0,0,0,.08)':'rgba(255,255,255,.04)';ctx.fillRect(-w/2+3+r()*(w-6),-h/2+3+r()*(h-6),1.4,1.4);}
    for(let k=0,n=1+Math.floor(r()*3);k<n;k++)acUnit(-w/2+5+r()*(w-18),-h/2+5+r()*(h-16));
    if(t==='mart'){ctx.fillStyle='rgba(150,170,180,.32)';for(let k=0;k<3;k++)ctx.fillRect(-w*.25+k*w*.18,-h*.15,w*.1,h*.3);}
    if(t==='police'){ctx.strokeStyle='rgba(200,200,190,.35)';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(w*.2,0,Math.min(w,h)*.22,0,7);ctx.stroke();}
    if(t==='clinic'){ctx.fillStyle='rgba(170,60,50,.6)';ctx.fillRect(-w*.3-6,-2,12,4);ctx.fillRect(-w*.3-2,-6,4,12);}
    if(t==='apt'){ctx.fillStyle=shade(base,-12);ctx.fillRect(w*.18,-h*.32,10,9);}
    if(t==='army'){ctx.fillStyle='rgba(0,0,0,.2)';for(let k=1;k<4;k++)ctx.fillRect(-w/2,-h/2+h*k/4,w,1.4);}
  }
  ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=1;ctx.strokeRect(-w/2,-h/2,w,h);
}
function drawMapBase(t){
  const Mp=townMap(t),r=srand(Mp.seed),MW=Mp.w;
  ctx.fillStyle='#384030';ctx.fillRect(0,0,MW,MH);
  for(let i=0;i<700;i++){ctx.fillStyle=i%3?'rgba(0,0,0,.08)':'rgba(255,250,220,.03)';ctx.fillRect(r()*MW,r()*MH,2+r()*4,1.5+r()*2);}
  for(let i=0;i<10;i++){const x=r()*MW,y=r()*MH,g=ctx.createRadialGradient(x,y,0,x,y,40+r()*60);g.addColorStop(0,'rgba(20,24,14,.25)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(x-100,y-100,200,200);}
  if(Mp.harbor){const y0=Mp.yMax+6;const g=ctx.createLinearGradient(0,y0,0,MH);g.addColorStop(0,'#2c3a40');g.addColorStop(1,'#1c262b');ctx.fillStyle=g;ctx.fillRect(0,y0,MW,MH-y0);
    ctx.fillStyle='#4e4c46';ctx.fillRect(0,y0-6,MW,7);ctx.strokeStyle='rgba(200,210,220,.08)';ctx.lineWidth=1;for(let y=y0+8;y<MH;y+=7){ctx.beginPath();ctx.moveTo(r()*MW*.4,y);ctx.lineTo(MW*.4+r()*MW*.6,y);ctx.stroke();}
    for(let k=0;k<4;k++){const x=60+k*140+r()*30;ctx.fillStyle='#5a4a38';ctx.fillRect(x,y0-2,14,48);ctx.fillStyle='rgba(0,0,0,.3)';for(let y=y0;y<y0+46;y+=5)ctx.fillRect(x,y,14,1);}
    ctx.save();ctx.translate(MW*.7,MH-28);ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(3,4,46,11,0,0,7);ctx.fill();ctx.fillStyle='#d8d4c8';ctx.beginPath();ctx.moveTo(-46,-9);ctx.lineTo(36,-9);ctx.lineTo(48,0);ctx.lineTo(36,9);ctx.lineTo(-46,9);ctx.closePath();ctx.fill();ctx.fillStyle='#8a8478';ctx.fillRect(-26,-6,30,12);ctx.restore();}
  if(Mp.creek){ctx.lineCap='round';ctx.lineJoin='round';roadPath(Mp.creek.pts);ctx.strokeStyle='#3e4a34';ctx.lineWidth=Mp.creek.w+8;ctx.stroke();roadPath(Mp.creek.pts);ctx.strokeStyle='#2a3a42';ctx.lineWidth=Mp.creek.w;ctx.stroke();roadPath(Mp.creek.pts);ctx.strokeStyle='rgba(160,180,190,.12)';ctx.lineWidth=2;ctx.stroke();}
  ctx.lineCap='round';ctx.lineJoin='round';
  for(const rd of Mp.roads){roadPath(rd.pts);ctx.strokeStyle='#55534d';ctx.lineWidth=rd.w+8;ctx.stroke();}
  for(const rd of Mp.roads){roadPath(rd.pts);ctx.strokeStyle='#2d2e30';ctx.lineWidth=rd.w;ctx.stroke();}
  if(Mp.creek)for(const rd of Mp.roads)for(let i=0;i<rd.pts.length-1;i++){const a=rd.pts[i],b=rd.pts[i+1],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;if(lineDist(mx,my,Mp.creek.pts)<Mp.creek.w){ctx.save();ctx.translate(mx,my);ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));ctx.fillStyle='#6a6860';ctx.fillRect(-14,-rd.w/2-3,28,2.4);ctx.fillRect(-14,rd.w/2+.6,28,2.4);ctx.restore();}}
  for(const rd of Mp.roads)if(!rd.lane){roadPath(rd.pts);ctx.setLineDash([7,9]);ctx.strokeStyle='rgba(170,160,110,.4)';ctx.lineWidth=1.2;ctx.stroke();ctx.setLineDash([]);}
  ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=.7;for(let k=0;k<20;k++){const rd=Mp.roads[Math.floor(r()*Mp.roads.length)],p=rd.pts[Math.floor(r()*rd.pts.length)];let x=p[0]+r()*8-4,y=p[1]+r()*8-4;ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<4;j++){x+=r()*10-5;y+=r()*10-5;ctx.lineTo(x,y);}ctx.stroke();}
  const solid=Mp.bld.map(B=>Object.assign({},B,{w:B.w+14,h:B.h+14+B.sb*2}));
  const clear=(x,y,m)=>{for(const rd of Mp.roads)if(lineDist(x,y,rd.pts)<rd.w/2+5+m)return false;if(Mp.creek&&lineDist(x,y,Mp.creek.pts)<Mp.creek.w/2+3+m)return false;if(y>Mp.yMax)return false;
    for(const B of solid){const c=Math.cos(-B.a),s=Math.sin(-B.a),dx=x-B.x,dy=y-B.y,lx=dx*c-dy*s,ly=dx*s+dy*c;if(Math.abs(lx)<B.w/2+m&&Math.abs(ly)<B.h/2+m)return false;}return true;};
  t.bs.forEach((b,i)=>{const B=Mp.bld[i];ctx.save();ctx.translate(B.x,B.y);ctx.rotate(B.a);lotPart(b,B,srand(Mp.seed+i*17));ctx.restore();});
  t.bs.forEach((b,i)=>{const B=Mp.bld[i];ctx.fillStyle='rgba(0,0,0,.42)';const c=obbPts(B,0);ctx.beginPath();ctx.moveTo(c[0][0]+4,c[0][1]+5);for(let k=1;k<4;k++)ctx.lineTo(c[k][0]+4,c[k][1]+5);ctx.closePath();ctx.fill();
    ctx.save();ctx.translate(B.x,B.y);ctx.rotate(B.a);drawRoof(b,B,srand(Mp.seed+i*31));if(b.searched){ctx.fillStyle='rgba(10,12,14,.55)';ctx.fillRect(-B.w/2,-B.h/2,B.w,B.h);}ctx.restore();});
  for(let k=0,n=0;k<900&&n<90;k++){const x=r()*MW,y=r()*MH,rad=5+r()*6;if(clear(x,y,rad)){tree(x,y,rad);n++;}}
  for(let k=0;k<4;k++){const rd=Mp.roads[Math.floor(r()*Mp.roads.length)],i=Math.floor(r()*(rd.pts.length-1)),a=rd.pts[i],b=rd.pts[i+1];if(!a||!b)continue;const f=r(),x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f;
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0])+(r()-.5)*.8);ctx.fillStyle='rgba(0,0,0,.4)';ctx.fillRect(-8,-3,18,9);ctx.fillStyle=pick(['#4a4e52','#5a3a32','#3e4a42','#5a5446']);ctx.fillRect(-9,-4.5,18,9);ctx.fillStyle='rgba(20,24,28,.7)';ctx.fillRect(-3,-3.6,7,7.2);ctx.restore();}
}

/* ---------- interactive layer (screen units) ---------- */
let MAPCACHE=null,MAPXF=null;
function mapXf(x0,y0,w,h,MW){const s=Math.min(w/MW,h/MH);return{s,ox:x0+(w-MW*s)/2,oy:y0+(h-MH*s)/2};}
function bldScreen(B,X){return{x:X.ox+B.x*X.s,y:X.oy+B.y*X.s};}
function hitBuilding(p){if(!MAPXF||!G)return -1;const X=MAPXF,mx=(p.x-X.ox)/X.s,my=(p.y-X.oy)/X.s,Mp=townMap(G.town);
  for(let i=0;i<Mp.bld.length;i++){const B=Mp.bld[i],c=Math.cos(-B.a),s=Math.sin(-B.a),dx=mx-B.x,dy=my-B.y,lx=dx*c-dy*s,ly=dx*s+dy*c;if(Math.abs(lx)<B.w/2+6&&Math.abs(ly)<B.h/2+6)return i;}return -1;}
function hintIcon(kind,x,y){rr(x-8,y-7.5,16,15,3);ctx.fillStyle='rgba(10,12,14,.82)';ctx.fill();
  if(kind==='$')T('$',x,y+1,10.5,'#c9a45a','center');
  else if(kind==='gun'){ctx.fillStyle='#b8b2a2';ctx.fillRect(x-5,y-2.5,10,2.6);ctx.fillRect(x-5,y,3.2,4.2);}
  else if(kind==='gas'){ctx.fillStyle='#b8b2a2';ctx.fillRect(x-3.5,y-4.5,6,9);ctx.fillStyle='#8a3a2e';ctx.fillRect(x-2,y-2.5,3,2.5);}
  else if(kind==='med'){ctx.fillStyle='#b9473a';ctx.fillRect(x-4.5,y-1.3,9,2.6);ctx.fillRect(x-1.3,y-4.5,2.6,9);}}
function tickMark(x,y,r,on){ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=on?C.amber:'rgba(10,12,14,.75)';ctx.fill();ctx.lineWidth=1.4;ctx.strokeStyle=on?'#f0d8a0':'rgba(230,224,210,.5)';ctx.stroke();
  if(on){ctx.strokeStyle='#1a140c';ctx.lineWidth=2.2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x-r*.45,y);ctx.lineTo(x-r*.1,y+r*.38);ctx.lineTo(x+r*.5,y-r*.4);ctx.stroke();}}
function drawTownMap(x0,y0,w,h){
  const t=G.town,Mp=townMap(t),X=mapXf(x0,y0,w,h,Mp.w);MAPXF=X;
  const key=t.n+'|'+t.bs.map(b=>b.searched?1:0).join('');
  if(!MAPCACHE||MAPCACHE.key!==key){const c=makeCanvas(Mp.w*2.4,MH*2.4);withCtx(c,2.4,()=>drawMapBase(t));MAPCACHE={key,c};}
  ctx.save();rr(x0,y0,w,h,8);ctx.clip();ctx.fillStyle='#2a3024';ctx.fillRect(x0,y0,w,h);ctx.drawImage(MAPCACHE.c,X.ox,X.oy,Mp.w*X.s,MH*X.s);ctx.restore();
  const tk=G.tick||[],used=tk.reduce((a,i)=>a+t.bs[i].hours,0),labels=[];
  t.bs.forEach((b,i)=>{const B=Mp.bld[i],P=bldScreen(B,X),on=tk.includes(i),fits=b.hours<=G.hours-used;
    if(on){ctx.save();ctx.translate(P.x,P.y);ctx.rotate(B.a);ctx.lineWidth=2;ctx.strokeStyle=C.amber;ctx.strokeRect(-B.w*X.s/2-3,-B.h*X.s/2-3,B.w*X.s+6,B.h*X.s+6);ctx.restore();}
    else if(!b.searched&&!fits){ctx.save();ctx.translate(P.x,P.y);ctx.rotate(B.a);ctx.fillStyle='rgba(6,8,10,.4)';ctx.fillRect(-B.w*X.s/2,-B.h*X.s/2,B.w*X.s,B.h*X.s);ctx.restore();}
    // label below the footprint, flipped above if it would collide with another label
    const ext=(Math.abs(Math.sin(B.a))*B.w+Math.abs(Math.cos(B.a))*B.h)/2*X.s;
    ctx.font='bold 10px '+FONT;const nm=BT[b.type].n,tw=ctx.measureText(nm).width,lw=tw+(b.searched?16:30),lh=15;
    let ly=P.y+ext+3;const box=yy=>({x:P.x-lw/2,y:yy,w:lw,h:lh}),hit=bx=>labels.some(o=>bx.x<o.x+o.w&&o.x<bx.x+bx.w&&bx.y<o.y+o.h&&o.y<bx.y+bx.h);
    let L=box(ly);if(hit(L)||ly+lh>y0+h-2)L=box(P.y-ext-3-lh);L.y=clamp(L.y,y0+3,y0+h-lh-3);L.x=clamp(L.x,x0+3,x0+w-L.w-3);labels.push(L);
    rr(L.x,L.y,L.w,L.h,4);ctx.fillStyle=on?'rgba(60,44,22,.92)':'rgba(8,10,12,.8)';ctx.fill();
    T(nm,L.x+6,L.y+L.h/2+.5,10,b.searched?'#727a7e':on?C.amber:C.txt);
    if(b.searched){ctx.strokeStyle='#8a9a7a';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(L.x+L.w-11,L.y+7.5);ctx.lineTo(L.x+L.w-8.5,L.y+10.5);ctx.lineTo(L.x+L.w-4,L.y+4.5);ctx.stroke();}
    else T(b.hours+'h',L.x+L.w-5,L.y+L.h/2+.5,10,on?C.amber:fits?'#c9a45a':'#b86a5a','right');
    if(!b.searched){const hk=BT[b.type].hint;if(hk)hintIcon(hk,P.x,P.y);if(on)tickMark(P.x+B.w*X.s*.32,P.y-B.h*X.s*.32,7,true);}
  });
  btns.push({x:x0,y:y0,w,h,fn:null,map:true});
}
function mapTap(p){
  const i=hitBuilding(p);if(i<0)return;const b=G.town.bs[i];G.tick=G.tick||[];
  if(b.searched){G.flash={t:1,s:'Already searched.'};return;}
  const ix=G.tick.indexOf(i);if(ix>=0){G.tick.splice(ix,1);sfx('tap');return;}
  const used=G.tick.reduce((a,k)=>a+G.town.bs[k].hours,0);
  if(used+b.hours>G.hours){sfx('bad');G.flash={t:1.4,s:'Not enough daylight: '+(G.hours-used)+'h left, '+BT[b.type].n.toLowerCase()+' needs '+b.hours+'h.'};return;}
  G.tick.push(i);sfx('tap');
}
