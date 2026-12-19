/* ---------- rustic UI kit: nailed boards, scrap metal, taped paper, stencil, typewriter and marker ---------- */
const F_STEN="'DH Stencil','Black Ops One',Impact,sans-serif",F_TYPE="'DH Type','Special Elite','Courier New',monospace",F_MARK="'DH Marker','Permanent Marker','Comic Sans MS',cursive";
const INK={txt:'#2b2218',dim:'#6a5844',red:'#9a2a1e'};
const CREAM='#e6d9bb',CHALK='#ddd8cc';
let PAPER=false,FONTS_OK=false,PRESS=null;
function fontFor(sz,wt){return wt==='marker'?F_MARK:wt==='stencil'?F_STEN:(wt==='normal'||wt==='type')?F_TYPE:(sz>=15?F_STEN:F_TYPE);}
function inkCol(c){if(!PAPER)return c||C.txt;if(!c||c===C.txt||c===CREAM)return INK.txt;if(c===C.dim)return INK.dim;if(c===C.amber||c===C.red)return INK.red;return c;}
function T(s,x,y,sz,col,al,wt){ctx.font=sz+'px '+fontFor(sz,wt);ctx.textAlign=al||'left';ctx.textBaseline='middle';ctx.fillStyle=inkCol(col);ctx.fillText(s,x,y);}
function wrap(s,w,sz,wt){ctx.font=sz+'px '+fontFor(sz,wt||'normal');const out=[];let cur='';for(const wd of s.split(' ')){const t=cur?cur+' '+wd:wd;if(ctx.measureText(t).width>w&&cur){out.push(cur);cur=wd;}else cur=t;}out.push(cur);return out;}
function fitText(s,w,sz,wt){ctx.font=sz+'px '+fontFor(sz,wt);if(ctx.measureText(s).width<=w)return s;while(s.length>3&&ctx.measureText(s+'...').width>w)s=s.slice(0,-1);return s+'...';}
function seedOf(x,y,w,h){return((Math.round(x)*73856093)^(Math.round(y)*19349663)^(Math.round(w)*83492791)^Math.round(h*7))>>>0;}

/* distressed display text (stencil by default), rendered once per string and cached */
const TXC=new Map();
function TS(s,x,y,sz,col,al,font){
  s=String(s);col=inkCol(col);font=font||F_STEN;const key=s+'|'+sz+'|'+col+'|'+font+'|'+FONTS_OK;let e=TXC.get(key);
  if(!e){ctx.font=sz+'px '+font;const w=Math.ceil(ctx.measureText(s).width)+10,h=Math.ceil(sz*1.6),c=makeCanvas(w*2,h*2),g=c.getContext('2d');
    g.scale(2,2);g.font=sz+'px '+font;g.textBaseline='middle';g.fillStyle=col;g.fillText(s,5,h/2);
    if(font!==F_MARK){g.globalCompositeOperation='destination-out';const r=srand(hashStr(s)+sz);for(let i=0;i<w*h/22*(sz<20?.35:1);i++){g.globalAlpha=.2+r()*.65;g.fillRect(r()*w,r()*h,r()*2.2+.4,r()*1.4+.4);}g.globalAlpha=.55;for(let i=0;i<2+w/60;i++)g.fillRect(r()*w,r()*h,r()*w*.35,.7);}
    e={c,w,h};TXC.set(key,e);if(TXC.size>500)TXC.delete(TXC.keys().next().value);}
  const ox=al==='center'?-e.w/2:al==='right'?-e.w:0;ctx.drawImage(e.c,x+ox-5,y-e.h/2,e.w,e.h);
  return e.w-10;
}

/* irregular rectangle path (cut, not rounded) */
function jagRect(x,y,w,h,j,r){const p=[],seg=(x0,y0,x1,y1,n)=>{for(let i=0;i<n;i++){const f=i/n;p.push([x0+(x1-x0)*f+(r()-.5)*j,y0+(y1-y0)*f+(r()-.5)*j]);}};
  const nx=Math.max(2,Math.round(w/16)),ny=Math.max(1,Math.round(h/16));seg(x,y,x+w,y,nx);seg(x+w,y,x+w,y+h,ny);seg(x+w,y+h,x,y+h,nx);seg(x,y+h,x,y,ny);
  ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);for(const q of p)ctx.lineTo(q[0],q[1]);ctx.closePath();}
function nailHead(x,y,s){s=s||1;ell(x+.6,y+.8,2*s,2*s,0,'rgba(0,0,0,.45)');ell(x,y,1.8*s,1.8*s,0,'#6d6a64');ell(x-.5,y-.5,.8*s,.8*s,0,'rgba(255,255,255,.35)');}
function rivet(x,y){ell(x+.6,y+.8,2.1,2.1,0,'rgba(0,0,0,.5)');const g=ctx.createRadialGradient(x-.7,y-.7,0,x,y,2.2);g.addColorStop(0,'#c2c0b8');g.addColorStop(1,'#55544f');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,2,0,7);ctx.fill();}
function woodGrain(x,y,w,h,r,base){
  ctx.fillStyle=base;ctx.fillRect(x,y,w,h);
  for(let i=0;i<h/2.2;i++){const yy=y+r()*h;ctx.strokeStyle=r()<.5?'rgba(0,0,0,.14)':'rgba(255,230,190,.06)';ctx.lineWidth=.6+r()*.8;ctx.beginPath();ctx.moveTo(x,yy);
    for(let xx=x;xx<=x+w;xx+=w/6)ctx.lineTo(xx,yy+Math.sin(xx*.05+i)*1.2+(r()-.5)*.8);ctx.stroke();}
  if(w>50&&r()<.7){const kx=x+w*(.2+r()*.6),ky=y+h*(.3+r()*.4);ell(kx,ky,4+r()*3,2+r()*1.5,0,'rgba(40,24,12,.45)');ell(kx,ky,1.6,1,0,'rgba(20,12,6,.6)');}
}
function scuffs(x,y,w,h,r,n,col){ctx.strokeStyle=col||'rgba(255,240,220,.08)';ctx.lineWidth=.6;ctx.beginPath();for(let i=0;i<n;i++){const sx=x+r()*w,sy=y+r()*h,l=4+r()*14,a=r()*Math.PI;ctx.moveTo(sx,sy);ctx.lineTo(sx+Math.cos(a)*l,sy+Math.sin(a)*l*.4);}ctx.stroke();}

/* cached surfaces */
const SFC=new Map();
function surface(kind,w,h,seed,fn){w=Math.round(w);h=Math.round(h);const key=kind+'|'+w+'|'+h+'|'+(seed%13);let c=SFC.get(key);
  if(!c){c=makeCanvas((w+16)*2,(h+16)*2);withCtx(c,2,()=>{ctx.translate(8,8);fn(w,h,srand(seed%13*977+w*31+h));});SFC.set(key,c);if(SFC.size>260)SFC.delete(SFC.keys().next().value);}
  return c;}
function blit(c,x,y,w,h){ctx.drawImage(c,x-8,y-8,w+16,h+16);}
const BOARDS={dark:['#3a2b1d','#33261a','#40301f'],wood:['#6e5435','#5e472c','#7a5f3d'],primary:['#6c2a1f','#5e241b','#7a3123'],dis:['#3b342c','#352f28','#423a31'],metal:['#5b6064','#4f5458','#666b6e']};
function drawBoardSfc(w,h,r,kind){
  const cols=BOARDS[kind]||BOARDS.wood,n=h>50?Math.round(h/24):1,ph=h/n;
  ctx.fillStyle='rgba(0,0,0,.55)';jagRect(2,3,w,h,1.6,r);ctx.fill();
  for(let i=0;i<n;i++){const y0=i*ph;ctx.save();jagRect(0,y0,w,ph-(n>1?1:0),1.4,r);ctx.clip();
    if(kind==='metal'){const g=ctx.createLinearGradient(0,y0,0,y0+ph);g.addColorStop(0,shade(cols[0],12));g.addColorStop(1,shade(cols[0],-14));ctx.fillStyle=g;ctx.fillRect(0,y0,w,ph);scuffs(0,y0,w,ph,r,w/4,'rgba(255,255,255,.07)');
      for(let k=0;k<4;k++){ell(r()<.5?r()*12:w-r()*12,y0+r()*ph,6+r()*10,3+r()*5,0,'rgba(120,60,25,.25)');}}
    else{woodGrain(0,y0,w,ph,r,cols[Math.floor(r()*3)]);
      if(kind==='primary'){ctx.fillStyle='rgba(20,8,4,.18)';for(let k=0;k<w*ph/70;k++)ctx.fillRect(r()*w,y0+r()*ph,2+r()*7,1+r()*2);ctx.fillStyle='rgba(120,90,60,.35)';for(let k=0;k<w*ph/300;k++){ctx.fillRect(r()*w,y0+r()*ph,3+r()*10,1.5+r()*3);}}}
    const g=ctx.createLinearGradient(0,y0,0,y0+ph);g.addColorStop(0,'rgba(255,240,210,.12)');g.addColorStop(.15,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.35)');ctx.fillStyle=g;ctx.fillRect(0,y0,w,ph);
    ctx.restore();ctx.strokeStyle='rgba(15,9,4,.75)';ctx.lineWidth=1.2;jagRect(0,y0,w,ph-(n>1?1:0),1.4,srand(i*7+w));ctx.stroke();
    if(kind==='metal'){rivet(5,y0+5);rivet(w-5,y0+5);rivet(5,y0+ph-5);rivet(w-5,y0+ph-5);}else if(w>40){nailHead(6,y0+ph/2);nailHead(w-6,y0+ph/2);}}
}
function board(x,y,w,h,kind){blit(surface('b'+kind,w,h,seedOf(x,y,w,h),(W,H,r)=>drawBoardSfc(W,H,r,kind)),x,y,w,h);}
function plate(x,y,w,h){blit(surface('plate',w,h,seedOf(x,y,w,h),(W,H,r)=>{ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(2,3,W,H);
  const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#2f3335');g.addColorStop(1,'#232628');ctx.fillStyle=g;jagRect(0,0,W,H,1,r);ctx.fill();
  scuffs(0,0,W,H,r,W*H/80,'rgba(255,255,255,.06)');for(let k=0;k<3;k++)ell(r()*W,r()<.5?H-2:2,8+r()*14,3+r()*3,0,'rgba(110,55,22,.28)');
  ctx.strokeStyle='rgba(0,0,0,.8)';ctx.lineWidth=1.2;jagRect(0,0,W,H,1,srand(W));ctx.stroke();ctx.strokeStyle='rgba(255,255,255,.07)';ctx.strokeRect(2,2,W-4,H-4);
  if(W>30&&H>22){rivet(5,5);rivet(W-5,5);rivet(5,H-5);rivet(W-5,H-5);}}),x,y,w,h);}
function paperSfc(W,H,r,tint){
  ctx.fillStyle='rgba(0,0,0,.5)';jagRect(3,5,W,H,3,r);ctx.fill();
  const g=ctx.createLinearGradient(0,0,W*.3,H);g.addColorStop(0,tint||'#ddd1b3');g.addColorStop(1,shade(tint||'#ddd1b3',-22));ctx.fillStyle=g;jagRect(0,0,W,H,3,r);ctx.fill();
  ctx.save();jagRect(0,0,W,H,3,srand(5));ctx.clip();
  for(let i=0;i<W*H/14;i++){ctx.fillStyle=r()<.5?'rgba(90,60,30,.06)':'rgba(255,255,255,.08)';ctx.fillRect(r()*W,r()*H,1+r()*2,1);}
  for(let i=0;i<2;i++){const x=r()*W,y=r()*H,rad=14+r()*26;ctx.strokeStyle='rgba(120,80,40,.16)';ctx.lineWidth=2+r()*2;ctx.beginPath();ctx.arc(x,y,rad,r()*3,r()*3+4.6);ctx.stroke();}
  const ex=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.75);ex.addColorStop(0,'rgba(0,0,0,0)');ex.addColorStop(1,'rgba(100,60,20,.32)');ctx.fillStyle=ex;ctx.fillRect(0,0,W,H);
  if(H>120){ctx.fillStyle='rgba(0,0,0,.06)';ctx.fillRect(0,H*.5,W,1.2);ctx.fillStyle='rgba(255,255,255,.12)';ctx.fillRect(0,H*.5+1.2,W,1);}
  ctx.restore();
}
function paper(x,y,w,h,tint){blit(surface('paper'+(tint||''),w,h,seedOf(x,y,w,h),(W,H,r)=>paperSfc(W,H,r,tint)),x,y,w,h);}
function tape(x,y,w,a){ctx.save();ctx.translate(x,y);ctx.rotate(a||0);const h=w*.32;ctx.beginPath();ctx.moveTo(-w/2,-h/2);for(let i=0;i<=4;i++)ctx.lineTo(-w/2+w*i/4,-h/2+(i%2?1.2:-.6));ctx.lineTo(w/2+1.5,0);ctx.lineTo(w/2,h/2);for(let i=4;i>=0;i--)ctx.lineTo(-w/2+w*i/4,h/2+(i%2?-1:.7));ctx.lineTo(-w/2-1.5,0);ctx.closePath();
  ctx.fillStyle='rgba(214,200,150,.78)';ctx.fill();ctx.fillStyle='rgba(255,255,255,.14)';ctx.fillRect(-w/2,-h/2+1,w,h*.3);ctx.restore();}
function markerCircle(x,y,rx,ry,col,seed){const r=srand(seed||1);ctx.strokeStyle=col||INK.red;ctx.lineCap='round';ctx.lineJoin='round';
  for(let pass=0;pass<2;pass++){ctx.lineWidth=pass?1.2:2.4;ctx.globalAlpha=pass?.6:.9;ctx.beginPath();const a0=r()*6;for(let i=0;i<=26;i++){const a=a0+i/24*Math.PI*2.1,w=1+(r()-.5)*.08;const px=x+Math.cos(a)*rx*w,py=y+Math.sin(a)*ry*w;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.stroke();}ctx.globalAlpha=1;}
function markerTick(x,y,s,col){ctx.strokeStyle=col||INK.red;ctx.lineWidth=2.6*s/8;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(x-s*.55,y-s*.05);ctx.quadraticCurveTo(x-s*.25,y+s*.15,x-s*.12,y+s*.5);ctx.quadraticCurveTo(x+s*.2,y-s*.3,x+s*.75,y-s*.7);ctx.stroke();}
function markerCross(x,y,s,col){ctx.strokeStyle=col||'rgba(20,16,12,.85)';ctx.lineWidth=2.4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x-s,y-s*.85);ctx.quadraticCurveTo(x,y+s*.05,x+s,y+s*.9);ctx.moveTo(x+s*.9,y-s);ctx.quadraticCurveTo(x+s*.1,y,x-s*.95,y+s*.8);ctx.stroke();}
function sprayLine(x1,y1,x2,y2,w,col){const r=srand(Math.round(x1*7+y1));ctx.strokeStyle=col;ctx.lineCap='round';ctx.globalAlpha=.85;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.quadraticCurveTo((x1+x2)/2,(y1+y2)/2+(r()-.5)*4,x2,y2);ctx.stroke();ctx.globalAlpha=.35;ctx.fillStyle=col;for(let i=0;i<40;i++){const f=r(),px=x1+(x2-x1)*f+(r()-.5)*w*2.2,py=y1+(y2-y1)*f+(r()-.5)*w*2.2;ctx.fillRect(px,py,1.2,1.2);}
  for(let i=0;i<3;i++){const f=r(),px=x1+(x2-x1)*f;ctx.fillRect(px,y1+w/2,1.4,4+r()*9);}ctx.globalAlpha=1;}

function tallies(x,y,left,total){   // chalk tally marks: hours of daylight left
  const r=srand(7);ctx.lineCap='round';let cx=x;
  for(let i=0;i<total;i++){const g=i%5===4,on=i<left;if(!g){ctx.strokeStyle=on?'rgba(230,225,210,.92)':'rgba(230,225,210,.16)';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(cx+(r()-.5),y-8);ctx.lineTo(cx+(r()-.5)*1.5,y+8);ctx.stroke();cx+=6;}
    else{ctx.strokeStyle=on?'rgba(230,225,210,.92)':'rgba(230,225,210,.16)';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(cx-25,y+6);ctx.lineTo(cx+1,y-6);ctx.stroke();cx+=10;}}
  return cx-x;}
/* the table everything sits on */
let TABLE=null;
function tableBG(){if(TABLE&&TABLE.vw===VW)return TABLE.c;const c=makeCanvas(VW*1.5,VH*1.5);withCtx(c,1.5,()=>{const r=srand(77);const ph=VH/7;
  for(let i=0;i<7;i++){woodGrain(0,i*ph,VW,ph,r,['#2a2017','#251c14','#2e2319'][i%3]);ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(0,i*ph,VW,1.5);}
  for(let i=0;i<5;i++){const x=r()*VW,y=r()*VH;ctx.strokeStyle='rgba(60,40,20,.25)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,12+r()*10,0,7);ctx.stroke();}
  const g=ctx.createRadialGradient(VW/2,VH/2,VH*.3,VW/2,VH/2,VW*.7);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.6)');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);});
  TABLE={vw:VW,c};return c;}
function drawTable(){ctx.drawImage(tableBG(),0,0,VW,VH);}

/* widgets */
function btn(x,y,w,h,label,fn,o){o=o||{};btns.push({x,y,w,h,fn,dis:o.dis});
  const kind=o.dis?'dis':(o.line===C.amber?'primary':(o.kind||'wood'));const pressed=PRESS&&PRESS.x===x&&PRESS.y===y&&performance.now()-PRESS.t<140;
  const wasP=PAPER;PAPER=false;ctx.save();if(pressed)ctx.translate(1,2);
  board(x,y,w,h,kind);
  const tc=o.dis?'#7a7064':(kind==='primary'?'#f0e2c0':(o.tc&&o.tc!==C.amber&&o.tc!==C.txt?o.tc:CREAM));
  const sz=Math.min(o.sz||16,h*.46);
  TS(fitText(label,w-12,sz,'stencil'),x+w/2,y+h/2+(o.sub?-6:1),sz,tc,'center');
  if(o.sub)T(fitText(o.sub,w-10,10.5,'normal'),x+w/2,y+h/2+10,10.5,o.dis?'#6a6258':'#c8b896','center','normal');
  ctx.restore();PAPER=wasP;}
function bar(x,y,w,h,f,col,bg){
  if(h<5){ctx.fillStyle=bg||'rgba(0,0,0,.6)';ctx.fillRect(x,y,w,h);if(f>0){ctx.fillStyle=col;ctx.fillRect(x,y,w*clamp(f,0,1),h);}return;}
  ctx.fillStyle='rgba(0,0,0,.7)';ctx.fillRect(x-1,y-1,w+2,h+2);ctx.fillStyle=bg||'#14100c';ctx.fillRect(x,y,w,h);
  if(f>0){const fw=w*clamp(f,0,1);ctx.fillStyle=col;ctx.fillRect(x,y,fw,h);ctx.fillStyle='rgba(0,0,0,.25)';for(let i=0;i<fw;i+=5)ctx.fillRect(x+i,y,2,h);ctx.fillStyle='rgba(255,255,255,.12)';ctx.fillRect(x,y,fw,1);}
  ctx.fillStyle='rgba(0,0,0,.6)';for(let i=1;i<10;i++)ctx.fillRect(x+w*i/10,y+h-2,1,2);}
function rr(x,y,w,h,r){ctx.beginPath();ctx.rect(x,y,w,h);}
function hudPanel(x,y,w,h){plate(x,y,w,h);}
function modalCard(w,h,dim,yOff){btns.push({x:0,y:0,w:VW,h:VH,fn:()=>{}});ctx.fillStyle='rgba(0,0,0,'+(dim===undefined?.62:dim)+')';ctx.fillRect(0,0,VW,VH);
  const x=(VW-w)/2,y=(VH-h)/2+(yOff||0);paper(x,y,w,h);tape(x+22,y+2,44,-.35);tape(x+w-22,y+2,44,.3);PAPER=true;return{x,y};}
function chip(x,y,w,h,label,val,col){plate(x,y,w,h);T(label,x+9,y+h/2+1,9.5,'#9a958a','left','normal');TS(String(val),x+w-8,y+h/2+1,17,col&&col!==C.txt?col:CREAM,'right');}
function loadFonts(){if(!document.fonts||!document.fonts.load)return;Promise.all(['DH Stencil','DH Type','DH Marker'].map(f=>document.fonts.load('20px "'+f+'"'))).then(()=>{FONTS_OK=true;TXC.clear();SFC.clear();SCN=null;MAPCACHE=null;}).catch(()=>{});}
