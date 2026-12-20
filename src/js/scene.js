/* ---------- interiors: where the crew is holed up each night ---------- */
const INT={
  house:   {wall:['#4f463c','#3f372f'],paper:true,trim:'#2e251d',floor:'planks',f:['#5a4331','#4b372a'],win:3,where:'a boarded-up family home',pieces:['table','door','mattress','planks','shelf','fridge']},
  church:  {wall:['#57534a','#47433b'],panel:true,trim:'#2b2219',floor:'planks',f:['#3e3128','#34291f'],win:3,stained:true,where:'a roadside chapel',pieces:['pew','planks','door','crate','pew']},
  store:   {wall:['#5e6360','#4d524f'],trim:'#2d3130',floor:'tile',f:['#77786f','#66685f'],win:0,where:'a gutted supermarket',pieces:['shelf','crate','fridge','planks','cart']},
  mill:    {wall:['#4b4a45','#3c3b37'],corr:true,trim:'#262624',floor:'concrete',f:['#55524c','#4a4843'],win:2,where:'an old lumber mill',pieces:['crate','pallet','planks','drum']},
  office:  {wall:['#66625a','#57534c'],rail:true,trim:'#3a3732',floor:'carpet',f:['#3b4245','#333a3c'],win:3,where:'the county records office',pieces:['cabinet','table','door','planks']},
  garage:  {wall:['#55554e','#45453f'],block:true,trim:'#2a2a27',floor:'concrete',f:['#4d4c47','#43423e'],win:1,where:'an auto repair garage',pieces:['drum','tires','crate','planks']},
  station: {wall:['#5f6466','#4f5456'],rail:true,trim:'#2f3335',floor:'tile',f:['#5d605c','#50534f'],win:2,where:'the police station',pieces:['cabinet','table','door','sandbag']},
  barn:    {wall:['#5a4636','#4a3a2c'],vplank:true,trim:'#2a1f16',floor:'planks',f:['#4e3d2c','#43342a'],win:2,where:'an old hay barn',pieces:['hay','pallet','planks','crate','hay']},
  motel:   {wall:['#5c5348','#4c443a'],paper:true,trim:'#2e271f',floor:'carpet',f:['#463c46','#3c343d'],win:2,where:'a roadside motel',pieces:['mattress','door','table','cabinet','mattress']},
  terminal:{wall:['#3d474c','#323b40'],corr:true,trim:'#22282b',floor:'concrete',f:['#494c4d','#3f4243'],win:2,where:'the ferry terminal',pieces:['crate','drum','sandbag','pallet']},
};
const DEC=2;let SCN=null,GRAIN=null,GPAT=null;
function lampPos(){return{x:bxAt(300)+132,y:300};}
function sceneFor(style){
  style=style||'house';const key=style+'|'+Math.round(VW);if(SCN&&SCN.key===key)return SCN;
  const w=VW*DEC,h=VH*DEC,bg=makeCanvas(w,h),nt=makeCanvas(w,h),lt=makeCanvas(VW/2,VH/2);
  withCtx(bg,DEC,()=>drawInterior(style));withCtx(lt,.5,()=>drawLighting(style));
  SCN={key,style,bg,nt,lt};resetDecals();return SCN;
}
function resetDecals(){if(!SCN)return;const c=SCN.nt.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,SCN.nt.width,SCN.nt.height);c.drawImage(SCN.bg,0,0);}
function stamp(fn){if(SCN)withCtx(SCN.nt,DEC,fn);}
function drawGrain(){
  if(!GRAIN){GRAIN=makeCanvas(128,128);const g=GRAIN.getContext('2d'),im=g.createImageData(128,128);for(let i=0;i<im.data.length;i+=4){const v=Math.random()*255|0;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;}g.putImageData(im,0,0);}
  if(!GPAT)GPAT=ctx.createPattern(GRAIN,'repeat');if(!GPAT)return;
  ctx.save();ctx.globalAlpha=.03;const ox=Math.random()*128,oy=Math.random()*128;ctx.translate(-ox*.5,-oy*.5);ctx.scale(.5,.5);ctx.fillStyle=GPAT;ctx.fillRect(0,0,VW*2+130,VH*2+130);ctx.restore();
}

/* ---------- perspective helpers ---------- */
function fX(x0,y){const v=VPX();return v+(x0-v)*(y-VPY)/(VH-VPY);}       // x on a depth line that meets the bottom edge at x0
function depthYs(n,a,b){a=a||FT;b=b||VH;const z0=1/(a-VPY),z1=1/(b-VPY),o=[];for(let i=0;i<=n;i++)o.push(VPY+1/(z0+(z1-z0)*i/n));return o;}
function floorQuad(xa,xb,ya,yb,fill){ctx.beginPath();ctx.moveTo(fX(xa,ya),ya);ctx.lineTo(fX(xb,ya),ya);ctx.lineTo(fX(xb,yb),yb);ctx.lineTo(fX(xa,yb),yb);ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
function floorBlob(x,y,r,col){const s=SY(y),g=ctx.createRadialGradient(x,y,0,x,y,r*s);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');ctx.save();ctx.translate(x,y);ctx.scale(1,.42);ctx.translate(-x,-y);ctx.fillStyle=g;ctx.fillRect(x-r*s,y-r*s,r*s*2,r*s*2);ctx.restore();}

/* ---------- building interior ---------- */
function drawInterior(st){
  const I=INT[st];
  drawWall(I,st);drawFloor(I);dressFloor(st);
  let g=ctx.createLinearGradient(0,FT,0,FT+44);g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,FT,VW,44);
  moonShafts(I);drawCamp();
  g=ctx.createLinearGradient(0,0,150,0);g.addColorStop(0,'rgba(0,0,0,.7)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,150,VH);
}
function winXs(I){const o=[];for(let i=0;i<I.win;i++)o.push(VW*.08+(VW*.6)*(i+.5)/I.win-28);return o;}
function drawWall(I,st){
  let g=ctx.createLinearGradient(0,0,0,FT);g.addColorStop(0,shade(I.wall[1],-20));g.addColorStop(1,I.wall[0]);ctx.fillStyle=g;ctx.fillRect(0,0,VW,FT);
  if(I.paper){ctx.fillStyle='rgba(255,236,200,.035)';for(let x=0;x<VW;x+=18)ctx.fillRect(x,0,8,FT-30);ctx.fillStyle=I.wall[1];ctx.fillRect(0,FT-30,VW,30);ctx.fillStyle='rgba(0,0,0,.18)';for(let x=0;x<VW;x+=46)ctx.fillRect(x,FT-30,1.5,30);ctx.fillStyle=I.trim;ctx.fillRect(0,FT-32,VW,3);}
  if(I.panel){ctx.fillStyle=shade(I.trim,12);ctx.fillRect(0,FT-38,VW,38);ctx.fillStyle='rgba(0,0,0,.25)';for(let x=0;x<VW;x+=40)ctx.fillRect(x,FT-36,2,36);ctx.fillStyle=I.trim;ctx.fillRect(0,FT-40,VW,3);}
  if(I.corr){for(let x=0;x<VW;x+=7){ctx.fillStyle=(x/7)%2?'rgba(255,255,255,.035)':'rgba(0,0,0,.12)';ctx.fillRect(x,0,3.5,FT);}ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(0,18,VW,4);ctx.fillStyle='#2e3234';for(let x=60;x<VW;x+=180)ctx.fillRect(x,0,8,FT);}
  if(I.block){ctx.strokeStyle='rgba(0,0,0,.2)';ctx.lineWidth=1;for(let y=4,r=0;y<FT;y+=11,r++){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(VW,y);ctx.stroke();ctx.beginPath();for(let x=(r%2)*13;x<VW;x+=26){ctx.moveTo(x,y);ctx.lineTo(x,y+11);}ctx.stroke();}}
  if(I.vplank){for(let x=0;x<VW;x+=17){ctx.fillStyle=shade(I.wall[(x/17)%2|0],Math.round(rnd(-8,8)));ctx.fillRect(x,0,16,FT);ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(x+16,0,1.4,FT);}ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(0,30,VW,3);}
  if(I.rail){ctx.fillStyle=shade(I.wall[0],-16);ctx.fillRect(0,FT-34,VW,34);ctx.fillStyle=I.trim;ctx.fillRect(0,FT-36,VW,3);}
  for(let i=0;i<16;i++){const x=rnd(0,VW),w=rnd(10,46),sg=ctx.createLinearGradient(0,0,0,FT);sg.addColorStop(0,'rgba(20,15,10,0)');sg.addColorStop(1,'rgba(20,15,10,.2)');ctx.fillStyle=sg;ctx.fillRect(x,rnd(8,40),w,FT);}
  wallProps(st);
  for(const x of winXs(I))drawWindow(x,12,56,52,I.stained);
  ctx.fillStyle=I.trim;ctx.fillRect(0,FT-5,VW,5);ctx.fillStyle='rgba(0,0,0,.4)';ctx.fillRect(0,FT-1,VW,1.5);
}
function drawWindow(x,y,w,h,stained){
  ctx.fillStyle='#1b1814';ctx.fillRect(x-4,y-4,w+8,h+8);
  if(stained){const cols=['#5a3a36','#384a5a','#5a5634','#3a5a48','#4a3a58'];for(let r=0;r<4;r++)for(let c=0;c<3;c++){ctx.fillStyle=cols[(r*3+c)%5];ctx.fillRect(x+c*w/3,y+r*h/4,w/3,h/4);}ctx.fillStyle='rgba(180,190,220,.12)';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#15130f';ctx.lineWidth=1.4;for(let r=1;r<4;r++){ctx.beginPath();ctx.moveTo(x,y+r*h/4);ctx.lineTo(x+w,y+r*h/4);ctx.stroke();}}
  else{const g=ctx.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#58667a');g.addColorStop(1,'#1c2430');ctx.fillStyle=g;ctx.fillRect(x,y,w,h);ctx.fillStyle='rgba(200,210,230,.12)';ctx.beginPath();ctx.moveTo(x+6,y);ctx.lineTo(x+18,y);ctx.lineTo(x+4,y+h);ctx.lineTo(x,y+h);ctx.closePath();ctx.fill();}
  ctx.fillStyle='#29241e';ctx.fillRect(x+w/2-1.5,y,3,h);ctx.fillRect(x,y+h/2-1.5,w,3);
  for(let k=0;k<3;k++){const by=y+7+k*17+rnd(-2,2),a=rnd(-.2,.2);ctx.save();ctx.translate(x+w/2,by);ctx.rotate(a);ctx.fillStyle=pick(['#5c4530','#4c3927','#685038']);ctx.fillRect(-w/2-7,-4,w+14,8);ctx.fillStyle='rgba(255,240,210,.07)';ctx.fillRect(-w/2-7,-4,w+14,1.4);ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(-w/2-7,3,w+14,1);ctx.fillStyle='#8a8a86';ctx.fillRect(-w/2-4,-1,1.6,1.6);ctx.fillRect(w/2+2,-1,1.6,1.6);ctx.restore();}
}
function wframe(x,y,w,h,inner){ctx.fillStyle='#2a221a';ctx.fillRect(x-2,y-2,w+4,h+4);ctx.fillStyle=inner;ctx.fillRect(x,y,w,h);ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(x,y+h-3,w,3);}
function wallProps(st){
  const W=VW;
  if(st==='house'){wframe(W*.7,24,26,32,'#5a5248');wframe(W*.78,30,18,22,'#4a4e52');ctx.fillStyle='#3a2e22';ctx.fillRect(W*.86,FT-50,60,46);ctx.fillStyle='rgba(0,0,0,.3)';for(let i=0;i<3;i++)ctx.fillRect(W*.86+4,FT-46+i*15,52,1.5);ell(W*.6,28,9,9,0,'#2e2820');ell(W*.6,28,7,7,0,'#b8b0a0');}
  else if(st==='church'){ctx.fillStyle='#2e241a';ctx.fillRect(W*.76,14,5,40);ctx.fillRect(W*.76-12,24,29,5);ctx.fillStyle='#3a2e22';ctx.fillRect(W*.84,FT-44,70,40);ctx.fillStyle='#5a4a3a';ctx.fillRect(W*.84,FT-46,70,4);}
  else if(st==='store'){for(let x=-10;x<W;x+=92){ctx.fillStyle='#3c3f3e';ctx.fillRect(x,4,84,FT-6);for(let r=0;r<4;r++){ctx.fillStyle='#262928';ctx.fillRect(x+3,10+r*21,78,17);for(let k=0;k<12;k++){if(Math.random()<.45)continue;ctx.fillStyle=pick(['#6a5a44','#4e5a60','#6a4a3e','#5a6248','#7a7466','#584c5a']);const hh=rnd(7,15);ctx.fillRect(x+5+k*6.4,27+r*21-hh,5.2,hh);}ctx.fillStyle='#4e5250';ctx.fillRect(x+3,27+r*21,78,2);}}ctx.fillStyle='rgba(140,40,30,.5)';ctx.fillRect(W*.3,2,120,10);}
  else if(st==='mill'){ctx.fillStyle='#3a2e22';for(let x=40;x<W;x+=150){ctx.fillRect(x,0,10,FT);ctx.save();ctx.translate(x+5,10);ctx.rotate(.5);ctx.fillRect(0,0,70,6);ctx.restore();}ctx.strokeStyle='#2a2a28';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(W*.55,0);ctx.lineTo(W*.55,48);ctx.stroke();ctx.fillStyle='#4a3a2a';ctx.fillRect(W*.55-6,48,12,10);}
  else if(st==='office'||st==='station'){ctx.fillStyle='#6a5a40';ctx.fillRect(W*.62,20,70,40);for(let i=0;i<9;i++){ctx.fillStyle=pick(['#b8b2a2','#c6bead','#c8c0a8']);ctx.save();ctx.translate(W*.62+8+(i%3)*21,26+Math.floor(i/3)*12);ctx.rotate(rnd(-.15,.15));ctx.fillRect(0,0,15,10);ctx.restore();}ell(W*.84,30,9,9,0,'#2b2b2b');ell(W*.84,30,7.4,7.4,0,'#c8c4b8');
    if(st==='station'){for(let i=0;i<7;i++){ctx.fillStyle=shade('#4e5a62',i%2?-6:0);ctx.fillRect(W*.86+i*14,FT-64,13,60);ctx.fillStyle='rgba(0,0,0,.4)';for(let k=0;k<3;k++)ctx.fillRect(W*.86+i*14+3,FT-60+k*4,7,1.4);}}}
  else if(st==='garage'){ctx.fillStyle='#5a5a52';ctx.fillRect(W*.55,10,120,50);ctx.fillStyle='rgba(0,0,0,.25)';for(let x=0;x<120;x+=6)for(let y=0;y<50;y+=6)ctx.fillRect(W*.55+x+2,12+y,1.4,1.4);ctx.fillStyle='#2a2c2e';for(let i=0;i<7;i++)ctx.fillRect(W*.55+8+i*16,18+(i%3)*4,3,22-(i%3)*6);ctx.fillStyle='#4a4c4c';ctx.fillRect(W*.78,4,150,FT-6);ctx.fillStyle='rgba(0,0,0,.3)';for(let y=8;y<FT;y+=8)ctx.fillRect(W*.78,y,150,2);}
  else if(st==='barn'){for(const hx of [W*.58,W*.66,W*.62]){const hy=hx===W*.62?FT-58:FT-30;ctx.fillStyle='#8a7440';ctx.fillRect(hx,hy,52,26);ctx.strokeStyle='rgba(60,45,20,.5)';ctx.lineWidth=1;ctx.beginPath();for(let k=0;k<12;k++){const yy=hy+3+k*2;ctx.moveTo(hx+2,yy);ctx.lineTo(hx+50,yy+rnd(-1,1));}ctx.stroke();ctx.fillStyle='rgba(40,30,10,.4)';ctx.fillRect(hx+15,hy,3,26);ctx.fillRect(hx+35,hy,3,26);}
    ctx.strokeStyle='#3a2c1e';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(W*.8,12);ctx.lineTo(W*.84,FT-6);ctx.stroke();ctx.lineWidth=1.4;for(let k=-1;k<=1;k++){ctx.beginPath();ctx.moveTo(W*.8+k*3,12);ctx.lineTo(W*.8+k*4,0);ctx.stroke();}
    ctx.strokeStyle='#2a2a28';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(W*.9,24,9,0,Math.PI*2);ctx.stroke();}
  else if(st==='motel'){wframe(W*.66,22,40,28,'#4a5a5e');ctx.fillStyle='rgba(220,200,140,.25)';ctx.beginPath();ctx.moveTo(W*.66,50);ctx.lineTo(W*.66+18,34);ctx.lineTo(W*.66+40,50);ctx.fill();
    ctx.fillStyle='#22201e';ctx.fillRect(W*.82,FT-62,46,32);ctx.fillStyle='#3a4448';ctx.fillRect(W*.82+4,FT-58,38,24);ctx.fillStyle='#2a2622';ctx.fillRect(W*.8,FT-30,70,26);
    ctx.fillStyle='#8a7a4a';ctx.fillRect(W*.55,26,26,16);T('12',W*.55+13,34,10,'#2a2018','center','stencil');}
  else if(st==='terminal'){ctx.fillStyle='#454c4e';ctx.fillRect(W*.5,6,170,FT-8);ctx.fillStyle='rgba(0,0,0,.35)';for(let y=10;y<FT;y+=7)ctx.fillRect(W*.5,y,170,2);for(let i=0;i<10;i++){ctx.fillStyle=i%2?'#8a7a3a':'#222';ctx.beginPath();ctx.moveTo(W*.5+i*17,FT-12);ctx.lineTo(W*.5+i*17+17,FT-12);ctx.lineTo(W*.5+i*17+9,FT-4);ctx.lineTo(W*.5+i*17-8,FT-4);ctx.fill();}ctx.fillStyle='#1e2426';ctx.fillRect(W*.36,30,70,20);T('GATE 3',W*.36+35,40,11,'#a8a89a','center');}
}
function drawFloor(I){
  const f1=I.f[0],f2=I.f[1];ctx.fillStyle=f1;ctx.fillRect(0,FT,VW,VH-FT);
  if(I.floor==='planks'){
    const bw=30,ys=depthYs(9);let i=0;
    for(let x0=-480;x0<VW+760;x0+=bw,i++){
      ctx.fillStyle=shade(i%2?f1:f2,Math.round(rnd(-9,9)));ctx.beginPath();ctx.moveTo(fX(x0,FT),FT);ctx.lineTo(fX(x0+bw,FT),FT);ctx.lineTo(x0+bw,VH);ctx.lineTo(x0,VH);ctx.closePath();ctx.fill();
      ctx.strokeStyle='rgba(0,0,0,.38)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(fX(x0,FT),FT);ctx.lineTo(x0,VH);
      for(let k=1;k<ys.length;k++){if((k+i)%3)continue;const y=ys[k]+rnd(-5,5);ctx.moveTo(fX(x0,y),y);ctx.lineTo(fX(x0+bw,y),y);}ctx.stroke();
      ctx.strokeStyle='rgba(255,228,190,.035)';ctx.beginPath();const gx=x0+bw*rnd(.25,.75);ctx.moveTo(fX(gx,FT),FT);ctx.lineTo(gx,VH);ctx.stroke();
    }
  }else if(I.floor==='tile'){
    const ys=depthYs(9),tw=46;let i=0;
    for(let x0=-520;x0<VW+800;x0+=tw,i++)for(let k=0;k<ys.length-1;k++)floorQuad(x0,x0+tw,ys[k],ys[k+1],shade((i+k)%2?f1:f2,Math.round(rnd(-6,6))));
    ctx.strokeStyle='rgba(20,20,18,.35)';ctx.lineWidth=1;ctx.beginPath();for(let x0=-520;x0<VW+800;x0+=tw){ctx.moveTo(fX(x0,FT),FT);ctx.lineTo(x0,VH);}for(const y of ys){ctx.moveTo(0,y);ctx.lineTo(VW,y);}ctx.stroke();
  }else if(I.floor==='concrete'){
    for(let k=0;k<70;k++){const x=rnd(0,VW),y=rnd(FT,VH),r=rnd(20,90),g=ctx.createRadialGradient(x,y,0,x,y,r),d=Math.random()<.6;g.addColorStop(0,d?'rgba(0,0,0,.13)':'rgba(255,255,255,.035)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
    ctx.strokeStyle='rgba(0,0,0,.3)';ctx.lineWidth=1.2;ctx.beginPath();for(const y of depthYs(3)){ctx.moveTo(0,y);ctx.lineTo(VW,y);}for(let x0=-600;x0<VW+900;x0+=230){ctx.moveTo(fX(x0,FT),FT);ctx.lineTo(x0,VH);}ctx.stroke();
    ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=.8;for(let c=0;c<6;c++){let x=rnd(0,VW),y=rnd(FT+20,VH);ctx.beginPath();ctx.moveTo(x,y);for(let k=0;k<6;k++){x+=rnd(-18,18);y+=rnd(-5,8);ctx.lineTo(x,y);}ctx.stroke();}
    for(let k=0;k<5;k++)floorBlob(rnd(60,VW-120),rnd(FT+30,VH-20),rnd(40,80),'rgba(10,8,6,.35)');
  }else{
    for(let k=0;k<2600;k++){ctx.fillStyle=Math.random()<.5?'rgba(0,0,0,.09)':'rgba(255,255,255,.035)';ctx.fillRect(rnd(0,VW),rnd(FT,VH),1.2,1.2);}
    ctx.strokeStyle='rgba(0,0,0,.12)';ctx.lineWidth=1;ctx.beginPath();for(let x0=-600;x0<VW+900;x0+=60){ctx.moveTo(fX(x0,FT),FT);ctx.lineTo(x0,VH);}for(const y of depthYs(7)){ctx.moveTo(0,y);ctx.lineTo(VW,y);}ctx.stroke();
  }
  for(let k=0;k<12;k++)floorBlob(rnd(40,VW-60),rnd(FT+20,VH-10),rnd(30,60),'rgba(30,18,12,.35)');
  for(let k=0;k<4;k++)floorBlob(rnd(60,VW*.6),rnd(FT+40,VH-10),rnd(26,46),'rgba(52,12,9,.45)');
}
function floorPaper(x,y){const s=SY(y);ctx.save();ctx.translate(x,y);ctx.scale(s,s*.45);ctx.rotate(rnd(0,3));ctx.fillStyle=pick(['rgba(190,184,168,.6)','rgba(170,164,148,.5)']);ctx.fillRect(-6,-4,12,8);ctx.restore();}
function prop(name,x,y){
  const s=SY(y);ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  switch(name){
    case'chair':ell(0,0,14,3.5,0,'rgba(0,0,0,.35)');ctx.save();ctx.rotate(1.35);ctx.fillStyle='#4a3626';ctx.fillRect(-16,-12,18,3);ctx.fillRect(-16,-12,3,14);ctx.fillRect(-1,-12,3,14);ctx.fillRect(-16,-28,3,16);ctx.restore();break;
    case'rug':ctx.restore();ctx.save();floorQuad(x-120,x+60,y-26,y+24,'rgba(64,42,36,.55)');floorQuad(x-112,x+52,y-22,y+20,'rgba(96,70,52,.25)');ctx.restore();return;
    case'box':ell(0,0,16,4,0,'rgba(0,0,0,.35)');ctx.fillStyle='#6a5a40';ctx.fillRect(-12,-18,24,18);ctx.fillStyle='#7c6a4c';ctx.beginPath();ctx.moveTo(-12,-18);ctx.lineTo(-6,-23);ctx.lineTo(18,-23);ctx.lineTo(12,-18);ctx.fill();ctx.fillStyle='rgba(0,0,0,.2)';ctx.fillRect(-12,-11,24,2);break;
    case'can':ell(0,0,3,1,0,'rgba(0,0,0,.4)');ctx.fillStyle=pick(['#8a6a3a','#6a7a6a','#7a3a2e']);ctx.fillRect(-2,-5,4,5);break;
    case'tire':ell(0,-3,12,4.4,0,'#1c1e20');ell(0,-3.4,5,1.8,0,'#0d0e0f');break;
    case'log':ell(0,0,24,3.4,0,'rgba(0,0,0,.35)');ctx.fillStyle='#5a4230';rr(-24,-8,48,8,4);ctx.fill();ell(24,-4,3.5,4,0,'#8a6a48');break;
    case'pew':ctx.fillStyle='#33261a';ctx.fillRect(-50,-22,100,8);ctx.fillRect(-50,-14,100,5);ctx.fillStyle='#2a1f16';ctx.fillRect(-48,-9,4,9);ctx.fillRect(44,-9,4,9);break;
    case'desk':ell(0,0,32,5,0,'rgba(0,0,0,.35)');ctx.fillStyle='#4e4436';ctx.fillRect(-30,-22,60,6);ctx.fillStyle='#3e3628';ctx.fillRect(-28,-16,8,16);ctx.fillRect(20,-16,8,16);break;
    case'cart':ctx.save();ctx.rotate(-.5);ctx.strokeStyle='#6a6e70';ctx.lineWidth=1;ctx.beginPath();for(let u=-14;u<=14;u+=4){ctx.moveTo(u,-22);ctx.lineTo(u,-6);}for(let v=-22;v<=-6;v+=5){ctx.moveTo(-14,v);ctx.lineTo(14,v);}ctx.stroke();ctx.restore();break;
    case'crates':for(let k=0;k<3;k++){ctx.fillStyle=shade('#5e4a30',k*-8);ctx.fillRect(-30+k*20,-26-(k===1?22:0),22,26);ctx.strokeStyle='rgba(0,0,0,.35)';ctx.strokeRect(-30+k*20,-26-(k===1?22:0),22,26);}break;
    case'rope':ell(0,-2,11,3.6,0,'#6a5a3e');ell(0,-2.4,6,2,0,'#3a3226');break;
  }
  ctx.restore();
}
function dressFloor(st){
  for(let k=0;k<26;k++)floorPaper(rnd(30,VW*.75),rnd(FT+10,VH-6));
  for(let k=0;k<40;k++){ctx.fillStyle='rgba(200,210,215,.18)';ctx.fillRect(rnd(30,VW*.7),rnd(FT+10,VH-6),1.4,1);}
  const P={house:[['rug',VW*.32,250],['chair',VW*.22,128],['box',VW*.12,112]],church:[['pew',VW*.2,112],['pew',VW*.5,110],['box',VW*.36,124]],store:[['cart',VW*.28,140],['can',VW*.4,300],['can',VW*.45,330],['can',VW*.36,270],['box',VW*.15,118]],
    mill:[['log',VW*.24,116],['log',VW*.4,120],['crates',VW*.62,108]],office:[['desk',VW*.18,112],['desk',VW*.48,114],['chair',VW*.3,140]],garage:[['tire',VW*.3,124],['tire',VW*.36,300],['box',VW*.15,112]],
    station:[['desk',VW*.22,112],['chair',VW*.35,140],['box',VW*.5,118]],barn:[['crates',VW*.2,108],['rope',VW*.36,180],['log',VW*.5,118]],motel:[['desk',VW*.2,112],['chair',VW*.32,136],['box',VW*.48,116]],terminal:[['crates',VW*.2,108],['rope',VW*.34,200],['crates',VW*.52,108]]}[st]||[];
  for(const p of P)prop(p[0],p[1],p[2]);
}
function moonShafts(I){
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(const x of winXs(I)){const g=ctx.createLinearGradient(0,60,0,VH);g.addColorStop(0,'rgba(120,140,180,.07)');g.addColorStop(1,'rgba(120,140,180,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x,64);ctx.lineTo(x+56,64);ctx.lineTo(x-30,VH*.8);ctx.lineTo(x-120,VH*.75);ctx.closePath();ctx.fill();}
  ctx.restore();
}
function drawCamp(){   // where the crew sleeps, behind the barricade
  const bag=(x,y,col)=>{const s=SY(y);ctx.save();ctx.translate(x,y);ctx.scale(s,s*.5);ell(0,2,32,13,0,'rgba(0,0,0,.35)');rr(-30,-10,60,22,10);ctx.fillStyle=col;ctx.fill();ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(-30,-2,60,3);ell(-24,0,7,8,0,'rgba(220,210,190,.25)');ctx.restore();};
  bag(VW-52,150,'#3e4a3a');bag(VW-70,344,'#3a4252');
  prop('box',VW-34,236);prop('can',VW-58,252);prop('can',VW-50,258);prop('box',VW-28,390);
}
function drawLighting(st){
  const L=lampPos(),I=INT[st];
  ctx.fillStyle='rgba(3,5,9,.62)';ctx.fillRect(0,0,VW,VH);
  ctx.globalCompositeOperation='destination-out';
  let g=ctx.createRadialGradient(L.x,L.y-20,10,L.x,L.y-20,640);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.35,'rgba(0,0,0,.8)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);
  for(const x of winXs(I)){g=ctx.createRadialGradient(x-20,170,0,x-20,170,150);g.addColorStop(0,'rgba(0,0,0,.35)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);}
  ctx.globalCompositeOperation='source-over';
  g=ctx.createRadialGradient(L.x,L.y-20,0,L.x,L.y-20,320);g.addColorStop(0,'rgba(255,170,90,.12)');g.addColorStop(1,'rgba(255,170,90,0)');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);
  g=ctx.createRadialGradient(VW/2,VH*.55,VH*.45,VW/2,VH*.55,VW*.7);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.45)');ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);
}
