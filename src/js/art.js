/* ---------- art: all procedural, cartoon style with heavy ink outlines ---------- */
function limb(x1,y1,x2,y2,w,col){ctx.lineCap='round';ctx.strokeStyle=C.ink;ctx.lineWidth=w+3.2;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
function blob(x,y,rx,ry,col,rot){ctx.beginPath();ctx.ellipse(x,y,rx,ry,rot||0,0,7);ctx.fillStyle=col;ctx.fill();ctx.lineWidth=2.4;ctx.strokeStyle=C.ink;ctx.stroke();}
function shade(c,a){const n=parseInt(c.slice(1),16),r=clamp((n>>16)+a,0,255),g=clamp(((n>>8)&255)+a,0,255),b=clamp((n&255)+a,0,255);return'#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1);}

/* guns drawn in a local frame: origin = grip, +x = barrel direction */
function drawGun(id,flip){
  const w=WEAPONS[id],L=w.len;ctx.lineWidth=2;ctx.strokeStyle=C.ink;
  const R=(x,y,ww,hh,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,ww,hh);ctx.strokeRect(x,y,ww,hh);};
  switch(w.kind){
    case'pistol':R(-2,-3,L,5,'#3a3f44');R(-3,1,6,9,'#262a2d');if(id==='revolver'){R(2,-4,8,7,'#59606a');}break;
    case'smg':R(-6,-3,L,6,'#34383c');R(0,3,5,10,'#2a2d30');R(-14,-2,9,3,'#2a2d30');R(L-6,-4,6,3,'#444a50');break;
    case'long':R(-16,-2,16,6,'#7a5232');R(0,-3,L-2,4,'#41464b');R(L*.4,0,L*.4,5,'#7a5232');if(id==='rifle')R(4,-8,12,4,'#2a2d30');break;
    case'rifle':R(-15,-2,15,6,id==='ak'?'#7a5232':'#2b2f33');R(0,-3,L-4,6,'#33383d');R(6,3,5,11,'#24282b');R(L-8,-5,8,3,'#444a50');break;
    case'mini':R(-6,-8,18,14,'#3b4046');for(let i=-1;i<=1;i++)R(10,i*4-1.5,L-8,3,'#5b626a');R(-2,6,12,9,'#2a2d30');break;
    case'saw':R(-8,-8,18,14,'#d0572b');R(10,-4,L-8,7,'#9aa2a8');ctx.fillStyle='#2a2d30';for(let i=0;i<7;i++)ctx.fillRect(12+i*3.4,-6,1.6,2.5);R(-12,-3,5,8,'#2a2d30');break;
    case'bow':ctx.strokeStyle='#2a2d30';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(L*.7,-18);ctx.quadraticCurveTo(L*.95,0,L*.7,18);ctx.stroke();ctx.lineWidth=1;ctx.strokeStyle='#ddd';ctx.beginPath();ctx.moveTo(L*.7,-18);ctx.lineTo(L*.35,0);ctx.lineTo(L*.7,18);ctx.stroke();R(-4,-3,L*.7,5,'#4a5a3a');break;
    case'rpg':R(-14,-5,L+10,9,'#4d5a3b');ctx.beginPath();ctx.moveTo(L-4,-7);ctx.lineTo(L+8,0);ctx.lineTo(L-4,7);ctx.closePath();ctx.fillStyle='#7a3b2b';ctx.fill();ctx.stroke();R(0,4,5,9,'#2a2d30');break;
  }
}
const SKIN=['#e2b48f','#c98f66','#a8714b','#f0c9a4'],JACK=['#d9822b','#4d86b8','#b8483a','#6f9e55','#8a64b0'],PANT=['#3b4a63','#4a4038','#2f3a35','#5a4a3a'];
const CLO=['#7b3e3e','#4a5f7a','#6f6a4a','#5a4a6a','#3e5a4e','#8a7a5a'];

/* a living survivor, feet at 0,0, facing left in world space; aim = world angle of the gun */
function drawSurvivor(x,y,s,u,aim,gunId,tm){
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(0,1,19*s,5*s,0,0,7);ctx.fill();
  ctx.scale(-s,s);ctx.lineJoin='round';
  const la=Math.PI-aim,hurt=u.hurt>0,sk=hurt?'#fff':SKIN[u.sk%4],jk=hurt?'#fff':JACK[u.jk%5],pn=hurt?'#fff':PANT[u.pn%4];
  const sw=u.mv?Math.sin(tm*8)*5:0;
  limb(-1,-26,-4-sw,-3,9,shade(pn,-18));limb(2,-26,4+sw,-3,9,pn);
  blob(-5-sw,-1.5,6,3,'#2b2118');blob(5+sw,-1.5,6,3,'#2b2118');
  if(u.pack)blob(-10,-40,7,13,shade(jk,-35),.1);
  ctx.beginPath();ctx.moveTo(-9,-27);ctx.lineTo(-8,-52);ctx.quadraticCurveTo(0,-57,9,-52);ctx.lineTo(9,-27);ctx.closePath();ctx.fillStyle=jk;ctx.fill();ctx.lineWidth=2.4;ctx.strokeStyle=C.ink;ctx.stroke();
  ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(-8,-34,17,5);ctx.fillStyle=shade(jk,40);ctx.fillRect(-8,-50,4,18);
  const sx=1,sy=-47,gx=sx+Math.cos(la)*4,gy=sy+Math.sin(la)*4+3;
  ctx.save();ctx.translate(gx,gy);ctx.rotate(la);
  ctx.scale(1,Math.cos(la)<0?-1:1);drawGun(gunId);ctx.restore();
  const fl=Math.min(WEAPONS[gunId].len*.55,22);
  limb(sx,sy,gx+Math.cos(la)*fl,gy+Math.sin(la)*fl,6.5,jk);blob(gx+Math.cos(la)*fl,gy+Math.sin(la)*fl,3.2,3.2,sk);
  limb(sx-2,sy+1,gx,gy,6.5,shade(jk,-22));blob(gx,gy,3.2,3.2,sk);
  // head
  blob(2,-61,9.5,10,sk);
  ctx.fillStyle=hurt?'#fff':(u.hair||'#3a2a1c');ctx.beginPath();ctx.arc(1,-63,9.8,Math.PI*.95,Math.PI*1.9);ctx.fill();
  if(u.cap){ctx.fillStyle=hurt?'#fff':u.cap;ctx.beginPath();ctx.arc(2,-64,10,Math.PI,Math.PI*2);ctx.fill();ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.stroke();ctx.fillRect(4,-65,12,3.5);ctx.strokeRect(4,-65,12,3.5);}
  ctx.fillStyle='#1b1410';ctx.fillRect(7,-62,2.4,3.2);
  ctx.restore();
}

/* zombies: feet at 0,0, facing right toward the barricade */
function drawZombie(z,tm){
  const t=ZT[z.t],s=z.s,hit=z.hit>0;
  ctx.save();ctx.translate(z.x,z.y);
  ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(0,1,(z.t==='dog'?20:z.t==='fat'?26:18)*s*t.sz,5*s,0,0,7);ctx.fill();
  if(z.stuck>0){ctx.fillStyle='#9aa2a8';ctx.fillRect(-10*s,-3*s,20*s,4*s);}
  ctx.scale(s*t.sz,s*t.sz);ctx.lineJoin='round';
  const sk=hit?'#fff':(z.col||t.col),dk=hit?'#fff':shade(sk,-45);
  const ph=z.ph,sw=Math.sin(ph)*(z.run?7:5);
  if(z.t==='dog'){
    const lg=[[-16,-1],[-9,1],[6,1],[13,-1]];
    lg.forEach((p,i)=>{const o=Math.sin(ph*1.2+i*1.6)*5;limb(p[0]+(i<2?-2:2),-14,p[0]+o,-1,5,i%2?dk:sk);});
    blob(-16,-24,6,3,sk,-.6);blob(-3,-20,18,8.5,sk);ctx.fillStyle='rgba(0,0,0,.2)';ctx.beginPath();ctx.ellipse(-3,-16,15,4,0,0,7);ctx.fill();
    blob(16,-24,7.5,6.5,sk);blob(23,-22,5.5,3.5,dk);ctx.fillStyle='#e6c040';ctx.fillRect(17,-27,3,3);ctx.fillStyle='#7a1f1a';ctx.fillRect(20,-20,6,2);
    ctx.restore();if(z.hp<z.max)zbar(z);return;}
  const lean=z.run?.35:.14,fat=z.t==='fat';
  const pn=hit?'#fff':shade(CLO[(z.cl+2)%6],-30),sh=hit?'#fff':CLO[z.cl%6];
  limb(-2,-26,-5-sw,-2,fat?12:9,shade(pn,-14));limb(2,-26,5+sw,-2,fat?12:9,pn);
  blob(-5-sw,-1.5,6,3,'#2b2118');blob(6+sw,-1.5,6,3,'#2b2118');
  ctx.save();ctx.translate(0,-26);ctx.rotate(lean);
  // torso
  ctx.beginPath();ctx.moveTo(-9-(fat?9:0),0);ctx.quadraticCurveTo(-11-(fat?8:0),-24,-4,-27);ctx.quadraticCurveTo(7,-30,11+(fat?9:0),-22);ctx.quadraticCurveTo(10+(fat?9:0),-8,9+(fat?10:0),0);ctx.closePath();
  ctx.fillStyle=sh;ctx.fill();ctx.lineWidth=2.4;ctx.strokeStyle=C.ink;ctx.stroke();
  ctx.fillStyle='rgba(0,0,0,.22)';ctx.beginPath();ctx.moveTo(-8,-4);ctx.lineTo(-3,-12);ctx.lineTo(2,-3);ctx.closePath();ctx.fill();   // torn hem
  if(z.t==='armored'){ctx.fillStyle=hit?'#fff':'#41505c';ctx.fillRect(-8,-26,17,20);ctx.strokeRect(-8,-26,17,20);ctx.fillStyle='#2d3841';ctx.fillRect(-8,-15,17,3);}
  for(const d of z.dec){ctx.fillStyle='rgba(120,20,16,.75)';ctx.beginPath();ctx.ellipse(d[0],d[1],d[2],d[2]*.7,0,0,7);ctx.fill();}
  // arms (reaching forward)
  const a1=-.15+Math.sin(ph)*.12,a2=.1+Math.cos(ph)*.12,ar=z.run?-.9:0;
  const sx=6,sy=-22,al=21;
  limb(sx,sy,sx+Math.cos(a1+ar)*al,sy+Math.sin(a1+ar)*al,6.5,shade(sh,-20));blob(sx+Math.cos(a1+ar)*al,sy+Math.sin(a1+ar)*al,3.4,3.4,sk);
  const hx=sx+Math.cos(a2+ar)*al,hy=sy+4+Math.sin(a2+ar)*al;
  limb(sx-1,sy+3,hx,hy,6.5,sh);blob(hx,hy,3.4,3.4,sk);
  if(z.weap){ctx.save();ctx.translate(hx,hy);ctx.rotate(-1.15);ctx.fillStyle='#6b4a2c';ctx.fillRect(-2,-26,4,28);ctx.strokeRect(-2,-26,4,28);
    if(z.weap==='sledge'){ctx.fillStyle='#8a929a';ctx.fillRect(-7,-32,14,9);ctx.strokeRect(-7,-32,14,9);}else{ctx.fillStyle='#b9c0c6';ctx.beginPath();ctx.moveTo(-2,-26);ctx.lineTo(8,-48);ctx.lineTo(3,-24);ctx.closePath();ctx.fill();ctx.stroke();}ctx.restore();}
  // head
  const hb=Math.sin(ph*.5)*1.2;
  blob(11,-35+hb,fat?10:8.8,9.4,sk,.2);
  ctx.fillStyle=hit?'#fff':(z.hair||'#2b2418');ctx.beginPath();ctx.arc(9,-38+hb,9,Math.PI*1.02,Math.PI*1.75);ctx.lineTo(10,-36+hb);ctx.fill();
  ctx.fillStyle='#16110d';ctx.fillRect(15,-30+hb,4.5,2.4);
  ctx.fillStyle=hit?'#fff':'#e8e0a0';ctx.beginPath();ctx.arc(16,-37+hb,2.7,0,7);ctx.fill();ctx.fillStyle=hit?'#fff':'#b0231c';ctx.beginPath();ctx.arc(16.8,-37+hb,1.3,0,7);ctx.fill();
  if(z.t==='armored'){ctx.fillStyle=hit?'#fff':'#35424d';ctx.beginPath();ctx.arc(10,-38+hb,10.2,Math.PI,Math.PI*2);ctx.fill();ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#222c34';ctx.fillRect(14,-39+hb,6,5);}
  ctx.restore();ctx.restore();
  if(z.hp<z.max)zbar(z);
}
function zbar(z){const w=24*z.s;bar(z.x-w/2,z.y-ZT[z.t].sz*74*z.s-6,w,3.5,z.hp/z.max,'#d9534a');}

/* traps */
function drawTrap(k,x,y,s,armed){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.lineJoin='round';
  if(k==='bear'){ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(0,1,13,4,0,0,7);ctx.fill();ctx.fillStyle='#8c949a';ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.fillRect(-12,-4,24,4);ctx.strokeRect(-12,-4,24,4);ctx.fillStyle='#c9d0d4';for(let i=-10;i<=10;i+=4){ctx.beginPath();ctx.moveTo(i,-4);ctx.lineTo(i+2,-10);ctx.lineTo(i+4,-4);ctx.fill();}}
  else if(k==='mine'){blob(0,-3,11,4.5,'#4b5340');ctx.fillStyle=armed?'#d33':'#533';ctx.fillRect(-1.5,-8,3,3);}
  else{blob(0,-14,6.5,14,'#c23a2b');ctx.fillStyle='#e8e2d0';ctx.fillRect(-6,-18,13,4);ctx.fillStyle='#2a2d30';ctx.fillRect(-2.5,-30,5,3);}
  ctx.restore();
}

/* barricade at x, boards between y0..y1, frac = health fraction: a chunky wall of planks, crates and sandbags */
function drawBarricade(x,y0,y1,frac,seed){
  const rows=9,h=(y1-y0)/rows;ctx.lineJoin='round';
  ctx.fillStyle='rgba(0,0,0,.32)';ctx.beginPath();ctx.ellipse(x+8,y1+2,34,7,0,0,7);ctx.fill();
  // back frame
  ctx.fillStyle='#4b3924';ctx.fillRect(x+10,y0-10,7,y1-y0+12);ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.strokeRect(x+10,y0-10,7,y1-y0+12);
  for(let i=0;i<rows;i++){
    const k=((i*5+2)%rows)/rows;if(frac<=0||k>=frac+.03)continue;
    const bw=50+((i*13)%9),ox=((i*29)%11)-6,yy=y0+i*h,wood=['#94703f','#80603a','#a27c4a','#6f5232'][i%4],dmg=frac<.5&&i%3===0;
    ctx.save();ctx.translate(x+ox,yy+h/2);ctx.rotate((((i*17)%7)-3)*.012);
    ctx.fillStyle=wood;ctx.fillRect(-bw/2,-h/2+1,bw,h-2);ctx.lineWidth=2.2;ctx.strokeStyle=C.ink;ctx.strokeRect(-bw/2,-h/2+1,bw,h-2);
    ctx.fillStyle='rgba(255,255,255,.14)';ctx.fillRect(-bw/2+3,-h/2+3,bw-6,3);ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(-bw/2+3,h/2-6,bw-6,3);
    ctx.strokeStyle='rgba(0,0,0,.28)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-bw/2+8,-3);ctx.lineTo(bw/2-10,-1);ctx.stroke();
    ctx.fillStyle='#c4cacd';ctx.beginPath();ctx.arc(-bw/2+7,0,2,0,7);ctx.arc(bw/2-7,0,2,0,7);ctx.fill();
    if(dmg){ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-6,-h/2+1);ctx.lineTo(-1,0);ctx.lineTo(-7,h/2-1);ctx.stroke();}
    ctx.restore();
  }
  // sandbags along the foot
  for(let i=0;i<4;i++){blob(x-26+i*17,y1-3,10,6.5,i%2?'#9a8a62':'#a8976a');}
}

/* night backdrop (sky, skyline, road). Skyline is generated once. */
const SKY=[];for(let l=0;l<2;l++){let x=-20;while(x<1000){const w=rnd(34,80),h=rnd(40,l?110:170);const wn=[];for(let i=0;i<8;i++)if(Math.random()<.18)wn.push([rnd(4,w-8),rnd(6,h-8)]);SKY.push({l,x,w,h,wn});x+=w+rnd(-6,10);}}
const STARS=[];for(let i=0;i<60;i++)STARS.push([Math.random()*1000,Math.random()*150,Math.random()*1.4+.4]);
function drawNightBG(tm){
  const g=ctx.createLinearGradient(0,0,0,235);g.addColorStop(0,'#070d22');g.addColorStop(.6,'#1d2447');g.addColorStop(1,'#6a4553');ctx.fillStyle=g;ctx.fillRect(0,0,VW,240);
  ctx.fillStyle='#fff';for(const s of STARS){ctx.globalAlpha=.4+.4*Math.sin(tm*1.5+s[0]);ctx.fillRect(s[0]%VW,s[1],s[2],s[2]);}ctx.globalAlpha=1;
  ctx.fillStyle='#e9e1b8';ctx.beginPath();ctx.arc(VW*.2,62,24,0,7);ctx.fill();ctx.fillStyle='rgba(20,26,60,.35)';ctx.beginPath();ctx.arc(VW*.2-7,57,24,0,7);ctx.fill();
  for(const b of SKY){if(b.x>VW+20)continue;const base=b.l?236:244,col=b.l?'#171c36':'#0e1226';ctx.fillStyle=col;ctx.fillRect(b.x,base-b.h,b.w,b.h);if(!b.l){ctx.fillStyle='#e8c060';for(const w of b.wn)ctx.fillRect(b.x+w[0],base-b.h+w[1],3,4);}}
  // ground
  const gg=ctx.createLinearGradient(0,236,0,VH);gg.addColorStop(0,'#2a2d33');gg.addColorStop(1,'#15171b');ctx.fillStyle=gg;ctx.fillRect(0,236,VW,VH-236);
  ctx.fillStyle='#3a3d44';ctx.fillRect(0,236,VW,5);ctx.fillStyle='#1c1e23';ctx.fillRect(0,241,VW,3);
  ctx.fillStyle='rgba(230,215,150,.28)';for(let x=-20;x<VW;x+=90)ctx.fillRect(x,312,48,3);
  ctx.fillStyle='rgba(255,255,255,.035)';for(let i=0;i<40;i++)ctx.fillRect((i*97)%VW,250+(i*53)%140,14+(i%5)*6,2);
  // low fog band
  const fg=ctx.createLinearGradient(0,222,0,262);fg.addColorStop(0,'rgba(120,130,160,0)');fg.addColorStop(.5,'rgba(120,130,160,.14)');fg.addColorStop(1,'rgba(120,130,160,0)');ctx.fillStyle=fg;ctx.fillRect(0,222,VW,40);
}

/* ---------- town map (top-down) ---------- */
function drawBuilding(b,x,y,w,h,opts){
  const d=BT[b.type],done=b.searched,off=!!opts.off,col=done?'#4a4f52':d.col;
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle='rgba(0,0,0,.35)';rr(4,6,w,h,6);ctx.fill();
  rr(0,0,w,h,6);ctx.fillStyle=shade(col,-38);ctx.fill();   // wall
  rr(0,0,w,h-10,6);ctx.fillStyle=col;ctx.fill();ctx.lineWidth=2.4;ctx.strokeStyle=C.ink;ctx.stroke();   // roof
  ctx.fillStyle='rgba(255,255,255,.14)';ctx.fillRect(6,5,w-12,4);
  ctx.fillStyle='rgba(0,0,0,.18)';for(let i=0;i<4;i++)ctx.fillRect(8+i*((w-16)/4),12,2,h-34);
  ctx.fillStyle='#2b2118';ctx.fillRect(w/2-7,h-10,14,9);          // door
  if(d.hint==='$'){ctx.beginPath();ctx.arc(w-17,19,9,0,7);ctx.fillStyle='#e8bd3c';ctx.fill();ctx.lineWidth=2;ctx.stroke();T('$',w-17,20,12,C.ink,'center');}
  else if(d.hint==='gun'){ctx.save();ctx.translate(w-30,14);ctx.fillStyle='#d9d3c0';ctx.fillRect(0,0,20,5);ctx.fillRect(0,4,6,9);ctx.restore();}
  else if(d.hint==='gas'){ctx.fillStyle='#e8e0cc';ctx.fillRect(w-26,9,9,16);ctx.fillStyle='#c23a2b';ctx.fillRect(w-24,11,5,5);}
  else if(b.type==='clinic'){ctx.fillStyle='#e8e0cc';ctx.fillRect(w-24,10,14,4);ctx.fillRect(w-19,5,4,14);}
  if(done){T('SEARCHED',w/2,h/2-6,12,'#aab1b4','center');}
  ctx.restore();
}
