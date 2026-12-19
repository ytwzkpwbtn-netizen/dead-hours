/* ---------- art: grounded, muted, painted look. No ink outlines; form comes from shading. ---------- */
let LS=1,FLASH=0;   // LS: which local side (+x/-x) faces the lamp; FLASH: hit flash
const EDGE='rgba(10,8,6,.42)';
function shade(c,a){const n=parseInt(c.slice(1),16),r=clamp((n>>16)+a,0,255),g=clamp(((n>>8)&255)+a,0,255),b=clamp((n&255)+a,0,255);return'#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1);}
function mixc(a,b,t){const A=parseInt(a.slice(1),16),B=parseInt(b.slice(1),16),f=(s)=>Math.round(((A>>s)&255)*(1-t)+((B>>s)&255)*t);return'#'+((1<<24)|(f(16)<<16)|(f(8)<<8)|f(0)).toString(16).slice(1);}
function fc(c){return FLASH>0?mixc(c,'#e8d8c8',.32):c;}
function ell(x,y,rx,ry,rot,fill,edge){ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),rot||0,0,6.2832);ctx.fillStyle=fill;ctx.fill();if(edge){ctx.lineWidth=.8;ctx.strokeStyle=edge;ctx.stroke();}}
function poly(pts,fill,edge){ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(edge){ctx.lineWidth=.8;ctx.strokeStyle=edge;ctx.stroke();}}
function spoly(pts,fill,edge){const n=pts.length,m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];ctx.beginPath();const s=m(pts[n-1],pts[0]);ctx.moveTo(s[0],s[1]);for(let i=0;i<n;i++){const p=pts[i],q=m(p,pts[(i+1)%n]);ctx.quadraticCurveTo(p[0],p[1],q[0],q[1]);}ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(edge){ctx.lineWidth=.8;ctx.strokeStyle=edge;ctx.stroke();}}
/* a limb as a shaded cylinder: dark core, lit stripe toward the lamp */
function limb(x1,y1,x2,y2,w,col){ctx.lineCap='round';ctx.strokeStyle=shade(col,-30);ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  const dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy)||1,ox=LS*dy/l*w*.17,oy=-LS*dx/l*w*.17;
  ctx.strokeStyle=col;ctx.lineWidth=w*.58;ctx.beginPath();ctx.moveTo(x1+ox,y1+oy);ctx.lineTo(x2+ox,y2+oy);ctx.stroke();}
/* two-bone IK: joint between a and b. bend +1 puts the joint toward +x for a downward limb (knees), -1 below (elbows) */
function ik(ax,ay,bx,by,l1,l2,bend){let dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)||.01;const dm=l1+l2-.05;if(d>dm){bx=ax+dx/d*dm;by=ay+dy/d*dm;dx=bx-ax;dy=by-ay;d=dm;}
  const a=Math.atan2(dy,dx),o=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));return[ax+Math.cos(a-bend*o)*l1,ay+Math.sin(a-bend*o)*l1,bx,by];}

/* ---------- human figure. Local frame: feet on y=0, facing +x, ~78 units tall ---------- */
function figLeg(hx,hy,f,col,shoe){const k=ik(hx,hy,f[0],f[1]-2.6,20,19,1);limb(hx,hy,k[0],k[1],7.6,col);limb(k[0],k[1],k[2],k[3],6,col);ell(k[2]+2.4,f[1]-1.3,4.6,2.1,0,shoe,EDGE);}
function figArm(sx,sy,h,sl,fore,skin){const e=ik(sx,sy,h[0],h[1],13,12.5,-1);limb(sx,sy,e[0],e[1],5.8,sl);limb(e[0],e[1],e[2],e[3],4.8,fore);ell(e[2],e[3],2.4,2.2,0,skin);}
function drawHead(x,y,rot,F,sk){
  ctx.save();ctx.translate(x,y);ctx.rotate(rot);
  spoly([[-5,-3],[-2,-6.4],[2.6,-6.2],[5.2,-3.4],[5.6,-1.2],[6.8,.6],[5.6,1.6],[5.6,3.4],[4,5.4],[1,6],[-2.6,4.6],[-5.2,1.4]],sk,EDGE);
  ell(-2,.4,3.2,4.8,0,'rgba(0,0,0,.17)');ell(-.4,.8,1.2,1.8,0,shade(sk,-34));
  if(F.zombie){
    if(F.scream)ell(4.2,3.4,2.6,3.4,0,'#100605');
    ell(3.3,-1.4,1.7,1.25,0,'#241210');ctx.fillStyle='#b9ad78';ctx.fillRect(3.6,-1.8,1,.9);
    poly([[3.2,3],[6,2.6],[5.4,5.6],[3,4.8]],'#1d0f0c');
    ell(1.2,-4.4,1.8,1.1,.3,'rgba(90,22,15,.75)');ell(4.4,1.4,1.5,1,0,'rgba(50,35,25,.3)');
  }else{ctx.fillStyle='#1b1511';ctx.fillRect(3.3,-1.7,1.3,1.1);ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(2.6,-2.8,2.6,.8);ctx.fillStyle='rgba(70,35,28,.5)';ctx.fillRect(4.1,3.4,1.6,.7);}
  if(F.hair&&!F.helmet){ctx.beginPath();ctx.moveTo(4.6,-4);ctx.quadraticCurveTo(1,-8.2,-4.4,-5.6);ctx.quadraticCurveTo(-6.6,-2.2,-4.6,F.longHair?7.5:3);ctx.quadraticCurveTo(-3,-.5,-.6,-3.4);ctx.quadraticCurveTo(2,-4.3,4.6,-4);ctx.closePath();ctx.globalAlpha=F.zombie?.8:1;ctx.fillStyle=fc(F.hair);ctx.fill();ctx.globalAlpha=1;}
  if(F.cap){ctx.beginPath();ctx.arc(0,-1.8,5.8,Math.PI*1.02,Math.PI*1.98);ctx.closePath();ctx.fillStyle=fc(F.cap);ctx.fill();poly([[3,-2.8],[9.4,-2.3],[9.1,-1.3],[3,-1.5]],fc(shade(F.cap,-22)));}
  if(F.helmet){ctx.beginPath();ctx.arc(0,-.8,6.8,Math.PI*.95,Math.PI*2.02);ctx.closePath();ctx.fillStyle=fc('#232a31');ctx.fill();ctx.strokeStyle=EDGE;ctx.lineWidth=.8;ctx.stroke();poly([[4.4,-2.6],[7.6,-2],[7.4,3.6],[4.6,3.2]],'rgba(120,140,150,.42)',EDGE);}
  ctx.restore();
}
function drawFigure(F){
  const th=F.lean||0,c=Math.cos(th),s=Math.sin(th),hx=F.hipX||0,hy=-40+(F.bob||0);
  const R=(x,y)=>[hx+x*c-y*s,hy+x*s+y*c];
  const fat=F.fat||0,sh=R(.5,-22),hd=R(2.2+(F.headFwd||0),-31.5);
  const skin=fc(F.skin),shirt=fc(F.shirt),pants=fc(F.pants),sleeve=fc(F.sleeve||F.shirt),fore=F.bare?skin:sleeve,shoe=fc(F.shoes||'#2a2420');
  const A=F.armsFn(sh);
  figArm(sh[0]-1.5,sh[1]+1,A.far,shade(sleeve,-30),shade(fore,-30),shade(skin,-30));
  if(F.mid)F.mid(sh);
  figLeg(hx-1,hy,F.legs[1],shade(pants,-26),shade(shoe,-10));
  figLeg(hx+1.2,hy,F.legs[0],pants,shoe);
  if(F.pack)spoly([R(-4.5,-21),R(-11.5,-20),R(-12.5,-7),R(-9,-4),R(-4.5,-5)],fc(F.pack),EDGE);
  spoly([R(-4.6-fat*2,2),R(-5.6-fat*3,-11),R(-5.8-fat,-21),R(-1.6,-26.4),R(3.2,-26),R(6.4+fat*3,-19),R(6+fat*8,-9),R(4.8+fat*4,2)],shirt,EDGE);
  ctx.save();ctx.clip();
  const g0=R(-7-fat*3,-10),g1=R(7+fat*7,-10),g=ctx.createLinearGradient(g0[0],g0[1],g1[0],g1[1]),dk='rgba(0,0,0,.36)',lt='rgba(255,236,210,.08)';
  if(LS>0){g.addColorStop(0,dk);g.addColorStop(.55,'rgba(0,0,0,0)');g.addColorStop(1,lt);}else{g.addColorStop(0,lt);g.addColorStop(.45,'rgba(0,0,0,0)');g.addColorStop(1,dk);}
  ctx.fillStyle=g;ctx.fillRect(hx-40,-95,80,100);
  ctx.strokeStyle='rgba(0,0,0,.18)';ctx.lineWidth=.9;let a=R(-2,-5),b=R(3.5,-14);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);a=R(-3,-15);b=R(1,-22);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
  if(F.vest){spoly([R(-5.4,-1),R(-5.8,-20),R(6,-20),R(6.6,-1)],fc('#262c33'),EDGE);const v=R(-3,-16);ctx.fillStyle='rgba(255,255,255,.07)';ctx.fillRect(v[0],v[1],8,1.6);}
  if(F.dec)for(const d of F.dec){const p=R(d[0],d[1]);ell(p[0],p[1],d[2],d[2]*.75,0,'rgba(66,13,10,.72)');}
  if(F.torn){const p=R(2,-1);poly([[p[0]-5,p[1]],[p[0]-2,p[1]-5],[p[0],p[1]-1],[p[0]+3,p[1]-6],[p[0]+5,p[1]]],shade(skin,-10));}
  ctx.restore();
  poly([R(-4.8-fat*2,2.5),R(-5-fat*2,-3),R(5+fat*4,-3),R(4.9+fat*4,2.5)],pants,EDGE);
  poly([R(-5-fat*2,-2.6),R(5+fat*4,-2.6),R(5+fat*4,-4.2),R(-5-fat*2,-4.2)],fc('#1e1a16'));
  const nk=R(.8,-25);limb(nk[0],nk[1],hd[0]-1,hd[1]+4,4.6,skin);
  drawHead(hd[0],hd[1],th*.6+(F.tilt||0),F,skin);
  figArm(sh[0]+1,sh[1]+1.5,A.near,sleeve,fore,skin);
  if(F.near)F.near(A.near);
}

/* ---------- guns: local frame, origin = grip, +x = barrel ---------- */
function drawGun(id){
  const w=WEAPONS[id],L=w.len,E='rgba(6,6,6,.6)';ctx.lineWidth=.7;ctx.strokeStyle=E;
  const B=(x,y,ww,hh,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,ww,hh);ctx.strokeRect(x,y,ww,hh);};
  const P=(pts,col)=>poly(pts,col,E);
  const st='#2b2f33',st2='#43474c',wd='#5a3f29',wd2='#6d4b2f',bk='#232527';
  switch(id){
    case'pistol':B(-2,-3.6,L,3.4,st2);B(-2,-.4,L-3,2,st);P([[-1,1.4],[3.6,1.4],[2,8],[-2.6,7.4]],bk);break;
    case'revolver':B(4,-3.2,L-4,2.4,st2);B(-1,-3.8,7,5,st);ell(3,-.9,2.6,2.6,0,st2,E);P([[-2,1],[2,1],[0,8],[-4,7]],wd);break;
    case'shotgun':P([[-18,-1],[-2,-2.5],[-1,2.5],[-16,5]],wd);B(-2,-3,10,5,st);B(8,-2.6,L-8,2,st2);B(12,-.6,12,3,wd2);break;
    case'sawnoff':P([[-9,-1],[-2,-2.5],[-1,2.5],[-6,6.5]],wd);B(-2,-3,8,5,st);B(6,-3,L-6,2,st2);B(6,-1,L-6,2,st2);break;
    case'rifle':P([[-18,-1],[-1,-2.5],[0,2.4],[-16,5]],wd);B(0,-2.4,L*.45,4,wd2);B(0,-2.6,L,2,st);B(4,-7,13,3,st2);B(6,-4.6,2,2.2,st);B(13,-4.6,2,2.2,st);break;
    case'ump':case'uzi':B(-4,-3,L,5.6,bk);B(L-4,-1.6,4,1.6,st2);B(1,2.4,3.2,id==='uzi'?10:9,st);if(id==='ump')P([[-4,-2],[-12,-1],[-12,2],[-4,2]],bk);break;
    case'm4':P([[-14,-1.5],[-3,-2],[-3,2.6],[-14,3.6]],bk);B(-3,-3,14,5.4,bk);B(11,-2.6,L-15,4,'#303337');B(L-4,-1.6,4,1.4,st2);B(2,2.2,3.4,9,bk);B(-1,-6,9,2.2,st);break;
    case'ak':P([[-14,-1.5],[-3,-2],[-3,2.6],[-13,4.4]],wd);B(-3,-3,14,5,st);B(11,-2.4,10,4,wd2);B(21,-1.8,L-21,1.8,st2);P([[3,2],[6.5,2],[9,10],[5.5,11]],st);break;
    case'minigun':B(-6,-6,16,12,st);for(let i=-1;i<=1;i++)B(10,i*3-1.2,L-8,2.4,st2);B(-2,5,10,7,bk);ctx.fillStyle='#7a6230';ctx.fillRect(-4,6,6,10);break;
    case'chainsaw':B(-8,-7,17,12,'#7d4a2e');B(-12,-3,5,7,bk);B(9,-3.4,L-8,6,'#7a7f83');ctx.fillStyle='#262829';for(let i=0;i<8;i++)ctx.fillRect(10+i*(L-10)/8,-4.6,1.4,1.6);break;
    case'bow':ctx.strokeStyle='#2a2c2a';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(-2,-18);ctx.quadraticCurveTo(6,0,-2,18);ctx.stroke();ctx.strokeStyle='rgba(220,215,200,.7)';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(-2,-18);ctx.lineTo(-16,0);ctx.lineTo(-2,18);ctx.stroke();B(-16,-.7,L,1.4,'#6b6250');break;
    case'club':B(-2,-2,L,3.6,'#4d5154');ctx.fillStyle='#2a2623';ctx.fillRect(-2,-2.2,8,4);ctx.fillStyle='rgba(255,255,255,.12)';ctx.fillRect(L-8,-1.4,6,1);break;
    case'machete':B(-7,-1.5,8,3.2,wd);P([[1,-2.4],[L-2,-3.4],[L+2,0],[2,2.4]],'#a2a8aa');ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(3,-1.6,L-8,.9);break;
    case'fireaxe':B(-4,-1.4,L,2.8,wd2);P([[L-14,-9],[L-3,-6],[L-3,5],[L-14,2]],'#8a2a22');P([[L-3,-6],[L+3,-1],[L-3,5]],'#b8bcbe');break;
    case'crossbow':B(-14,-1.6,28,3.2,wd);P([[9,-15],[17,-1],[9,13],[7,13],[13,-1],[7,-15]],'#262a2c');ctx.strokeStyle='rgba(225,220,205,.7)';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(8,-14);ctx.lineTo(-1,-1);ctx.lineTo(8,12);ctx.stroke();B(-2,-3.6,10,2,st);break;
    case'flaregun':B(-2,-4.6,L-2,4.8,'#a63a28');B(L-4,-4,4,3.4,'#e0c070');P([[-1,1],[3.6,1],[2,8],[-2.6,7.4]],bk);break;
    case'doublebarrel':P([[-16,-1],[-2,-2.5],[-1,2.5],[-14,5]],wd);B(-2,-3.2,9,5.4,st);B(7,-3.2,L-7,2.2,st2);B(7,-1,L-7,2.2,st2);B(14,-.6,10,3,wd2);break;
    case'lever':P([[-18,-1],[-1,-2.5],[0,2.4],[-16,5]],wd);B(0,-2.6,L,2.2,st);B(0,-.6,L*.5,3,wd2);ctx.strokeStyle=st2;ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(2,4,4.5,3.4,0,0,7);ctx.stroke();break;
    case'nailgun':B(-5,-3.5,17,7,'#c8a040');B(12,-2.4,L-12,4,st2);P([[0,3],[4,3],[6,11],[2,11]],bk);B(3,-7,7,3.6,'#2a2c2c');break;
    case'heavypistol':B(-2,-4.2,L,4,st2);B(-2,-1,L-3,2.6,st);P([[-1,1.6],[4,1.6],[2,9],[-3,8.4]],wd);B(L-6,-5.2,5,1.4,st);break;
    case'supsmg':B(-4,-3,L-6,5.6,bk);B(L-10,-2.4,14,4.4,'#1c1e20');B(1,2.4,3.2,9,st);P([[-4,-2],[-12,-1],[-12,2],[-4,2]],bk);break;
    case'dmr':P([[-16,-1],[-1,-2.5],[0,2.4],[-14,4.5]],bk);B(0,-3,L*.4,5,'#303337');B(L*.4,-2.2,L*.6,3,st2);B(5,-8,12,3.4,st);B(3,2,3.4,8,bk);break;
    case'molotov':ctx.fillStyle='rgba(120,160,110,.85)';ctx.strokeStyle=E;ctx.beginPath();ctx.moveTo(-3,6);ctx.lineTo(-3,-3);ctx.lineTo(-1,-6);ctx.lineTo(1,-6);ctx.lineTo(3,-3);ctx.lineTo(3,6);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#d7cdb0';ctx.fillRect(-1,-9,2,4);ctx.fillStyle='#ffae3a';ctx.beginPath();ctx.ellipse(0,-11,1.6,2.6,0,0,7);ctx.fill();break;
    case'pipebomb':B(-6,-3,12,6,'#6a6e70');B(-7.5,-3.6,2,7.2,'#4a4e50');B(5.5,-3.6,2,7.2,'#4a4e50');ctx.strokeStyle='#c8a050';ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(0,-3);ctx.quadraticCurveTo(2,-9,6,-8);ctx.stroke();break;
    case'lmg':P([[-14,-1.5],[-3,-2],[-3,2.6],[-14,3.6]],bk);B(-3,-3.2,16,6,bk);B(13,-2.4,L-17,4,'#303337');B(L-5,-1.8,5,3,st2);B(1,3,13,9,'#3a3d38');ctx.strokeStyle=st2;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(L-10,1);ctx.lineTo(L-14,9);ctx.moveTo(L-8,1);ctx.lineTo(L-5,9);ctx.stroke();break;
    case'grenadel':P([[-16,-1],[-2,-2.5],[-1,2.5],[-14,5]],wd);B(-2,-4.4,L*.35,7,'#3a3d3a');B(L*.35-2,-3.8,L*.65,6,'#46493f');B(L-5,-4.4,5,7.4,st);B(6,2.5,3.4,8,bk);break;
    case'flamer':B(-14,-7,13,16,'#a04030');B(-13,-8.4,11,2,'#6a2a22');B(0,-2,L-6,3.4,st);B(L-8,-3.6,8,6,'#c8a040');ctx.fillStyle='#ffb040';ctx.beginPath();ctx.arc(L+1,0,2.4,0,7);ctx.fill();break;
    case'amr':P([[-16,-1],[-1,-2.5],[0,2.6],[-14,5]],'#4a4d3e');B(0,-2.8,L,2.8,'#3e4138');B(L-6,-4,7,5,st);B(6,-10,16,4,st2);B(10,3,3.4,8,bk);break;
    case'autoshot':P([[-16,-1],[-2,-2.5],[-1,2.5],[-14,5]],bk);B(-2,-3.2,10,5.4,bk);B(8,-2.8,L-8,2.4,st2);ctx.fillStyle='#34373a';ctx.beginPath();ctx.arc(8,6,6.4,0,7);ctx.fill();ctx.stroke();B(12,-.6,12,3,'#3a3d3a');break;
    case'rpg':B(-14,-3.6,L+8,7,'#474c36');P([[L-4,-5],[L+8,0],[L-4,5]],'#54463a');B(0,3,3.6,8,bk);B(8,-7,6,3,st);break;
  }
}
function gunPose(id,sh,a,kick){
  const w=WEAPONS[id],dx=Math.cos(a),dy=Math.sin(a),px=-dy,py=dx;let g,fr,nr;
  switch(w.kind==='blade'||w.kind==='throw'?'pistol':w.kind){
    case'pistol':g=[sh[0]+dx*18+px*2,sh[1]+dy*18+py*2];nr=g;fr=[g[0]+dx*1.5+px,g[1]+dy*1.5+py];break;
    case'smg':g=[sh[0]+dx*11+px*3,sh[1]+dy*11+py*3];nr=g;fr=[g[0]+dx*10,g[1]+dy*10];break;
    case'saw':g=[sh[0]+dx*9+px*7,sh[1]+dy*9+py*7];nr=g;fr=[g[0]+dx*4-px*6,g[1]+dy*4-py*6];break;
    case'bow':g=[sh[0]+dx*21,sh[1]+dy*21];fr=g;nr=[sh[0]+dx*4,sh[1]+dy*4];break;
    default:g=[sh[0]+dx*5+px*3,sh[1]+dy*5+py*3];nr=g;const f=Math.min(w.len*.55,19);fr=[g[0]+dx*f,g[1]+dy*f];
  }
  if(kick){const k=kick*3.5,m=p=>[p[0]-dx*k,p[1]-dy*k];g=m(g);nr=m(nr);fr=m(fr);}
  return{g,fr,nr};
}
function muzzleOff(id){const w=WEAPONS[id];return(w.kind==='pistol'||w.kind==='blade'||w.kind==='throw'?18:w.kind==='smg'?11:w.kind==='saw'?9:w.kind==='bow'?5:5)+w.len;}

/* ---------- survivors ---------- */
const SKIN=['#c99a78','#a87454','#8a5a3e','#dcb090'],JACK=['#4f5640','#5a4836','#38424e','#55585a','#5e3f36'],PANT=['#363c47','#3e3a34','#2e3330','#4a4238'];
function drawSurvivor(x,y,s,u,aim,gunId,tm,st){
  st=st||{};ctx.save();ctx.translate(x,y);
  ell(0,0,15*s,3.8*s,0,'rgba(0,0,0,.32)');
  ctx.scale(-s,s);LS=-1;FLASH=u.hurt>0?1:0;
  let a=Math.PI-aim;if(a>Math.PI)a-=Math.PI*2;if(st.rl>0)a=Math.min(1.1,a+.8);
  const kick=st.kick||0,ar=a-kick*.16,br=Math.sin(tm*1.7+(u.sk||0)*1.3)*.5;let pose=null;
  drawFigure({lean:.05+kick*.03,bob:br*.4,legs:[[5.5,0],[-4.5,0]],skin:SKIN[(u.sk||0)%4],shirt:JACK[(u.jk||0)%5],pants:PANT[(u.pn||0)%4],shoes:'#2b2520',hair:u.hair||'#2b2118',cap:u.cap,pack:u.pack?'#3d4234':null,longHair:u.lh,
    armsFn:sh=>{pose=gunPose(gunId,sh,ar,kick);return{near:pose.nr,far:pose.fr};},
    mid:()=>{ctx.save();ctx.translate(pose.g[0],pose.g[1]);ctx.rotate(ar);drawGun(gunId);ctx.restore();}});
  FLASH=0;LS=1;ctx.restore();
}

/* ---------- zombies ---------- */
const ZSHIRT=['#5d5348','#4b5560','#6a6255','#57504f','#4f5a4c','#6b5a4a','#7a7468','#5a4446','#6c6c66'];
const ZPANT=['#33373d','#3d3a33','#2f3430','#45403a','#3a3f48'];
const ZSKIN=['#8a9080','#958f80','#7c8576','#9a9888','#86807a','#8e8678'];
function zLook(t){const dec=[];for(let i=0,n=ri(1,4);i<n;i++)dec.push([rnd(-4,5),rnd(-22,-2),rnd(1.5,3.6)]);
  return{skin:pick(ZSKIN),shirt:pick(ZSHIRT),pants:pick(ZPANT),hair:pick(['#2a241c','#3d3226','#1c1a18','#5a4a36','#6e6658']),dec,bare:Math.random()<.4,torn:Math.random()<.35,lh:Math.random()<.3,limp:Math.random()<.3,r1:rnd(0,6),lean:ZT[t].lean*rnd(.75,1.25),col:pick(['#4a3f33','#3a3632','#5a4c3c','#433c36'])};}
/* hit volumes in world space: head circle + body capsules */
function zParts(z){
  const D=ZT[z.t],S=z.s*D.sz*(z.big||1);
  if(z.t==='crawler')return{h:[z.x+66*S,z.y-9*S,7*S],caps:[[z.x+8*S,z.y-9*S,z.x+58*S,z.y-9*S,8*S]]};
  if(z.t==='dog')return{h:[z.x+24*S,z.y-31*S,6.5*S],caps:[[z.x-17*S,z.y-22*S,z.x+13*S,z.y-24*S,8*S]]};
  const th=z.lean+(z.atk?.08:0),c=Math.cos(th),s=Math.sin(th),R=(x,y)=>[z.x+(x*c-y*s)*S,z.y+(-40+x*s+y*c)*S];
  const h=R(2.4,-31.5),hp=R(0,2),sh=R(.5,-22);
  return{h:[h[0],h[1],7*S],caps:[[hp[0],hp[1],sh[0],sh[1],(z.t==='fat'?11.5:8)*S],[z.x,z.y-38*S,z.x+2*S,z.y-4*S,6*S]]};
}
function drawZFig(z,tm,dying){
  const p=z.ph,crawl=z.t==='crawler',run=z.t==='runner'||z.run||crawl,fat=z.t==='fat'||z.t==='bloater',atk=z.atk&&!dying,stuck=z.stuck>0;
  const st=run?15:fat?7:9.5,lf=run?6:3.2;let legs;
  if(atk||stuck||dying||crawl)legs=[[4.5,0],[-5,0]];
  else{const lm=z.limp?.55:1;legs=[[Math.sin(p)*st,-Math.max(0,Math.cos(p))*lf],[Math.sin(p+Math.PI)*st*lm,-Math.max(0,Math.cos(p+Math.PI))*lf*lm]];}
  const bob=atk||dying?0:-Math.abs(Math.sin(p))*1.6;
  let an,af,rn=.95,rf=.95;
  if(atk){an=-.6+Math.sin(tm*8+z.r1)*.55;af=-.35+Math.cos(tm*8+z.r1)*.5;rn=.9;rf=.85;}
  else if(run){an=.65+Math.sin(p);af=.65-Math.sin(p);rn=rf=.7;}
  else{an=-.15+Math.sin(p*.5+z.r1)*.14;af=1.1+Math.sin(p)*.2;}
  if(stuck){an=1.2+Math.sin(tm*12)*.2;af=1.3;}
  if(dying){an=-1.3;af=-.9;}
  if(z.weap&&!dying){an=atk?-2.1+Math.max(0,Math.sin(tm*5+z.r1))*2.4:1+Math.sin(p)*.2;rn=.92;}
  const L=25.5,arm=z.t==='armored';
  const SKN=z.t==='spitter'?'#7c9c58':z.t==='bloater'?'#a0a058':z.t==='screamer'?'#bab2aa':z.skin;
  drawFigure({lean:z.lean+(atk?.08:0),bob,legs,skin:SKN,scream:z.t==='screamer',shirt:arm?'#2b3138':z.shirt,pants:arm?'#24282d':z.pants,shoes:'#2a2420',hair:z.hair,zombie:true,bare:z.bare&&!arm,torn:z.torn&&!arm,dec:z.dec,fat:fat?1:0,vest:arm,helmet:arm,longHair:z.lh,tilt:.18+Math.sin(p*.5)*.06,headFwd:run?1:0,
    armsFn:sh=>({near:[sh[0]+Math.cos(an)*L*rn,sh[1]+Math.sin(an)*L*rn],far:[sh[0]+Math.cos(af)*L*rf,sh[1]+Math.sin(af)*L*rf]}),
    near:z.weap&&!dying?(h=>{ctx.save();ctx.translate(h[0],h[1]);ctx.rotate(an-.5);
      if(z.weap==='sledge'){ctx.fillStyle=fc('#5a4028');ctx.fillRect(-3,-1.2,28,2.4);poly([[22,-4.6],[30,-4.6],[30,4.6],[22,4.6]],fc('#5c6164'),EDGE);}
      else{ctx.fillStyle=fc('#3a2a1e');ctx.fillRect(-3,-1.3,8,2.6);poly([[5,-1.6],[26,-2.8],[27,0],[5,1.6]],fc('#959b9d'),EDGE);}
      ctx.restore();}):null});
}
function drawDog(z,tm){
  const p=z.ph*1.2,col=fc(z.col),dk=shade(col,-24),still=z.atk||z.dying>0||z.stuck>0;
  const leg=(hx,ph,c)=>{const fx=hx+(still?0:Math.sin(ph)*7.5),fy=still?0:-Math.max(0,Math.cos(ph))*4,k=ik(hx,-18,fx,fy,9.5,9.5,-1);limb(hx,-18,k[0],k[1],3.6,c);limb(k[0],k[1],k[2],k[3],2.8,c);};
  leg(-14,p+Math.PI,dk);leg(10,p,dk);
  limb(-19,-22,-26,-15+Math.sin(tm*6)*2,2.6,col);
  spoly([[-21,-22],[-14,-28],[2,-27],[12,-30],[16,-24],[12,-17],[0,-18.5],[-12,-17],[-20,-18]],col,EDGE);
  ell(-4,-19.6,10,2.2,0,'rgba(0,0,0,.2)');
  ctx.strokeStyle='rgba(0,0,0,.22)';ctx.lineWidth=.8;ctx.beginPath();for(let i=0;i<3;i++){ctx.moveTo(1+i*3,-25.5);ctx.lineTo(0+i*3,-20);}ctx.stroke();
  ell(-9,-25,3,1.8,0,'rgba(140,90,80,.32)');ell(6,-21,2.2,1.4,0,'rgba(70,14,10,.6)');
  leg(-12,p,col);leg(12,p+Math.PI,col);
  ctx.save();ctx.translate(0,z.atk?Math.sin(tm*10)*1.5:0);
  spoly([[11,-30],[17,-35],[23,-34.5],[30.5,-31],[31,-28],[24,-26],[17,-24]],col,EDGE);
  poly([[17,-35],[19,-40.5],[21.5,-34.5]],dk);ctx.fillStyle='#c4ac5e';ctx.fillRect(23.2,-33.2,1.4,1.2);
  poly([[25,-27.6],[31,-28.4],[30,-26.4],[25.6,-26.2]],'#4a1410');ctx.fillStyle='#d8d0b8';ctx.fillRect(27,-28.2,1,1);ctx.fillRect(29,-28.4,1,1);
  ctx.restore();
}
function drawZombie(z,tm,o){
  o=o||{};const D=ZT[z.t],S=z.s*D.sz*(z.big||1);
  ctx.save();ctx.translate(z.x,z.y);
  const df=o.corpse?1:z.dying>0?clamp(z.dying/.42,0,1):0;
  if(df<=0)ell(0,0,(z.t==='dog'?19:15+(z.t==='fat'?5:0))*S,3.8*S,0,'rgba(0,0,0,.32)');
  if(df>0){const e=df*df;ctx.scale(1,1-.5*e);if(z.t!=='dog')ctx.rotate(-e*1.52);}
  if(z.elite&&!o.corpse&&df<=0){const ac={armoured:'rgba(150,160,175,.55)',swift:'rgba(90,200,220,.5)',regen:'rgba(90,200,90,.5)',explosive:'rgba(240,150,40,.6)',alpha:'rgba(200,60,50,.55)',infected:'rgba(160,200,60,.5)'}[z.aff]||'rgba(200,60,50,.5)';ell(0,0,24*S,6*S,0,ac);}
  ctx.scale(S,S);FLASH=(!o.corpse&&z.hit>0)?1:0;LS=1;
  if(z.t==='crawler'){ctx.translate(0,-8);ctx.rotate(Math.PI/2);}
  if(z.t==='dog')drawDog(z,tm);else drawZFig(z,tm,df>0);
  if(z.t==='riot'&&df<=0){ctx.fillStyle='rgba(130,150,165,.55)';ctx.strokeStyle='rgba(20,24,28,.8)';ctx.lineWidth=1;ctx.beginPath();ctx.rect(14,-62,7,48);ctx.fill();ctx.stroke();ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(15,-60,2,20);}
  if(z.boss==='butcher'&&df<=0){poly([[-4,-30],[8,-30],[10,-6],[-6,-6]],'rgba(120,30,26,.9)');ctx.fillStyle='#b8bcbe';ctx.fillRect(14,-40,3,22);poly([[16,-44],[30,-40],[30,-24],[16,-22]],'#9aa0a4',EDGE);}
  if(z.boss==='choir'&&df<=0){ctx.strokeStyle='rgba(230,210,140,.8)';ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(3,-80,9,3,0,0,7);ctx.stroke();}
  FLASH=0;ctx.restore();
  if(z.elite&&!o.corpse&&df<=0){const ix=z.x+4*S,iy=z.y-(z.t==='dog'?52:92)*S;ctx.fillStyle='rgba(180,50,40,.95)';ctx.beginPath();ctx.moveTo(ix,iy-5);ctx.lineTo(ix+4,iy);ctx.lineTo(ix,iy+5);ctx.lineTo(ix-4,iy);ctx.closePath();ctx.fill();}
  if(!o.corpse&&df<=0&&z.hp<z.max&&z.hp>0&&!z.boss){const w=22*z.s;bar(z.x-w/2,z.y-(z.t==='dog'?46:86)*S,w,2.6,z.hp/z.max,'#a8463a','rgba(0,0,0,.55)');}
}

/* ---------- traps ---------- */
function drawTrap(k,x,y,s,armed){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  if(k==='wire'){ell(0,0,16,3.6,0,'rgba(0,0,0,.3)');ctx.strokeStyle='rgba(190,190,180,.9)';ctx.lineWidth=1.2;ctx.beginPath();for(let i=0;i<=14;i++){const px=-15+i*2.2,py=-2+(i%2?-4:2);i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.stroke();ctx.beginPath();for(let i=0;i<7;i++){ctx.moveTo(-14+i*4.6,-6);ctx.lineTo(-12+i*4.6,0);}ctx.stroke();}
  else if(k==='bear'){ell(0,0,12,3.4,0,'rgba(0,0,0,.35)');ell(0,-1,11,3,0,'#34373a',EDGE);
    if(armed){ctx.strokeStyle='#7a7f82';ctx.lineWidth=1.3;ctx.beginPath();ctx.ellipse(0,-1,10,3,0,0,6.283);ctx.stroke();ctx.fillStyle='#989ea2';for(let i=-8;i<=8;i+=3){ctx.beginPath();ctx.moveTo(i,-2.6);ctx.lineTo(i+1,-5);ctx.lineTo(i+2,-2.6);ctx.fill();}}
    else poly([[-9,-1],[9,-1],[6,-9],[-6,-9]],'#52565a',EDGE);
    ell(0,-1.2,2.4,1,0,'#5a5e60');}
  else if(k==='mine'){ell(0,0,11,3.2,0,'rgba(0,0,0,.35)');ell(0,-2,10,3.4,0,'#3a4030',EDGE);ell(0,-3,5,1.8,0,'#495039',EDGE);ctx.fillStyle=armed?'#9a2e22':'#3a2a22';ctx.fillRect(-1,-4.4,2,1.4);}
  else{ell(0,0,7,2.2,0,'rgba(0,0,0,.35)');const g=ctx.createLinearGradient(-6,0,6,0);g.addColorStop(0,'#55524b');g.addColorStop(.55,'#aaa394');g.addColorStop(1,'#625e56');ctx.fillStyle=g;
    ctx.beginPath();ctx.moveTo(-6,-1);ctx.lineTo(-6,-20);ctx.quadraticCurveTo(-6,-25,0,-25);ctx.quadraticCurveTo(6,-25,6,-20);ctx.lineTo(6,-1);ctx.closePath();ctx.fill();ctx.strokeStyle=EDGE;ctx.lineWidth=.8;ctx.stroke();
    ctx.fillStyle='#743226';ctx.fillRect(-6,-14,12,3);ctx.fillStyle='#38393b';ctx.fillRect(-2,-29,4,4);ctx.fillRect(-4,-27,8,1.6);}
  ctx.restore();
}
function drawLantern(x,y,s,tm){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  ell(0,0,8,2.4,0,'rgba(0,0,0,.4)');
  ctx.fillStyle='#2a2b2c';ctx.fillRect(-5,-4,10,4);ctx.fillRect(-4,-20,8,2.5);
  const f=.85+.15*Math.sin(tm*13)*Math.sin(tm*7.3);
  const g=ctx.createLinearGradient(0,-18,0,-4);g.addColorStop(0,'rgba(255,214,150,'+f+')');g.addColorStop(1,'rgba(230,150,70,'+f+')');ctx.fillStyle=g;ctx.fillRect(-3.6,-17.5,7.2,13.5);
  ctx.strokeStyle='#2a2b2c';ctx.lineWidth=1;ctx.strokeRect(-3.6,-17.5,7.2,13.5);ctx.beginPath();ctx.arc(0,-21,4,Math.PI,0);ctx.stroke();
  ctx.restore();
}

/* ---------- barricade: furniture panels along the barricade line, drawn in (u,v) face space ---------- */
function makeBarricade(style){
  const pool=INT[style].pieces,ps=[];let y=LANE_T-12;
  while(y<LANE_B+16){ps.push({t:pick(pool),y:Math.round(y),ox:rnd(-4,4),v:Math.random()});y+=rnd(13,19);}
  shuffle(ps.map((_,i)=>i)).forEach((ix,k)=>ps[ix].k=(k+.5)/ps.length);
  return ps;
}
function pboard(u,v,w,h,col){ctx.fillStyle=col;ctx.fillRect(u,v,w,h);ctx.fillStyle='rgba(255,235,200,.08)';ctx.fillRect(u,v,w,1.1);ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(u,v+h-1.1,w,1.1);
  ctx.strokeStyle='rgba(0,0,0,.14)';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(u+2,v+h*.4);ctx.lineTo(u+w-3,v+h*.5);ctx.stroke();ctx.strokeStyle=EDGE;ctx.lineWidth=.7;ctx.strokeRect(u,v,w,h);}
function nail(u,v){ctx.fillStyle='#8c8c88';ctx.fillRect(u,v,1.4,1.4);}
const PIECES={
  planks:t=>{ctx.fillStyle='#33261a';ctx.fillRect(2,-46,3,46);ctx.fillRect(21,-44,3,44);for(let i=0;i<5;i++){pboard(-2,-45+i*9,29,7,shade('#69503a',t+(i%2)*-9));nail(3,-42+i*9);nail(21.6,-42+i*9);}},
  door:t=>{const c=shade('#5e584e',t);ctx.fillStyle=c;ctx.fillRect(0,-50,24,50);ctx.strokeStyle='rgba(0,0,0,.28)';ctx.lineWidth=1;ctx.strokeRect(3.5,-46,17,18);ctx.strokeRect(3.5,-24,17,20);ctx.fillStyle='rgba(255,255,255,.06)';ctx.fillRect(0,-50,24,2);ell(19,-25,1.4,1.4,0,'#a09870');ctx.strokeStyle=EDGE;ctx.strokeRect(0,-50,24,50);},
  table:t=>{ctx.fillStyle='#3b2a1c';ctx.fillRect(3,-42,3,10);ctx.fillRect(20,-42,3,10);pboard(0,-34,26,32,shade('#5c4330',t));ctx.strokeStyle='rgba(0,0,0,.15)';ctx.beginPath();for(let i=1;i<4;i++){ctx.moveTo(0,-34+i*8);ctx.lineTo(26,-34+i*8);}ctx.stroke();},
  mattress:t=>{rr(0,-38,25,38,4);ctx.fillStyle=shade('#8a836f',t);ctx.fill();ctx.strokeStyle='rgba(60,70,90,.25)';ctx.lineWidth=1.4;ctx.beginPath();for(let u=4;u<25;u+=5){ctx.moveTo(u,-37);ctx.lineTo(u,-1);}ctx.stroke();ell(10,-22,6,4,0,'rgba(90,70,40,.3)');rr(0,-38,25,38,4);ctx.strokeStyle=EDGE;ctx.lineWidth=.8;ctx.stroke();},
  shelf:t=>{ctx.fillStyle=shade('#4a3a2c',t);ctx.fillRect(0,-34,26,34);for(let i=0;i<3;i++){ctx.fillStyle='#2e241b';ctx.fillRect(2,-31+i*10,22,8);for(let k=0;k<6;k++){ctx.fillStyle=['#5a4a3a','#4a5058','#6a5840','#4e3e3a'][(k+i)%4];ctx.fillRect(3+k*3.5,-30+i*10+(k%3),2.8,7-(k%3));}}ctx.strokeStyle=EDGE;ctx.strokeRect(0,-34,26,34);},
  fridge:t=>{const g=ctx.createLinearGradient(0,-50,0,0);g.addColorStop(0,shade('#a9a597',t));g.addColorStop(1,shade('#8a877b',t));ctx.fillStyle=g;rr(0,-50,22,50,2);ctx.fill();ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(0,-33,22,1);ctx.fillStyle='#6a6a64';ctx.fillRect(18,-45,1.6,9);ctx.fillRect(18,-28,1.6,12);ell(8,-12,4,2,0,'rgba(110,70,40,.35)');ctx.strokeStyle=EDGE;rr(0,-50,22,50,2);ctx.stroke();},
  pew:t=>{pboard(0,-38,30,11,shade('#3f2e21',t));pboard(0,-26,30,6,shade('#4a3626',t));ctx.fillStyle='#2b2018';ctx.fillRect(2,-20,4,20);ctx.fillRect(24,-20,4,20);},
  crate:t=>{const c=shade('#6e5636',t);for(let i=0;i<3;i++)pboard(0,-26+i*8.6,24,8,shade(c,i*-6));ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(1,-1);ctx.lineTo(23,-25);ctx.stroke();ctx.strokeStyle=EDGE;ctx.lineWidth=.8;ctx.strokeRect(0,-26,24,26);},
  pallet:t=>{for(let k=0;k<2;k++){const b=-k*11;for(let i=0;i<4;i++)pboard(i*7,b-10,6,3,shade('#7a6644',t));ctx.fillStyle='#4a3c28';ctx.fillRect(0,b-7,27,4);pboard(0,b-3,27,3,shade('#6d5a3c',t));}},
  drum:t=>{const g=ctx.createLinearGradient(0,0,18,0);g.addColorStop(0,shade('#4a3424',t));g.addColorStop(.5,shade('#7a5438',t));g.addColorStop(1,shade('#3e2c20',t));ctx.fillStyle=g;ctx.fillRect(0,-30,18,30);ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(0,-21,18,1.6);ctx.fillRect(0,-10,18,1.6);ell(9,-30,9,2.2,0,shade('#5a4030',t),EDGE);ctx.strokeStyle=EDGE;ctx.strokeRect(0,-30,18,30);},
  cabinet:t=>{ctx.fillStyle=shade('#5c6064',t);ctx.fillRect(0,-38,20,38);for(let i=0;i<3;i++){ctx.strokeStyle='rgba(0,0,0,.35)';ctx.strokeRect(2,-36+i*12,16,10.5);ctx.fillStyle='#8a8e90';ctx.fillRect(8,-32+i*12,4,1.6);}ctx.strokeStyle=EDGE;ctx.strokeRect(0,-38,20,38);},
  sandbag:t=>{for(let r=0;r<3;r++)for(let i=0;i<2;i++)ell(6+i*13+(r%2)*5,-5-r*8,7.5,4.6,0,shade(r%2?'#6f664e':'#7a7058',t),EDGE);},
  tires:t=>{for(let i=0;i<4;i++){ell(11,-4-i*7,12,4.4,0,'#1f2123',EDGE);ell(11,-4.6-i*7,5,1.8,0,'#0e0f10');}},
  hay:t=>{ctx.fillStyle=shade('#8a7440',t);ctx.fillRect(0,-26,28,26);ctx.strokeStyle='rgba(60,44,18,.5)';ctx.lineWidth=.8;ctx.beginPath();for(let k=0;k<11;k++){ctx.moveTo(1,-24+k*2.3);ctx.lineTo(27,-24+k*2.3+(k%3-1));}ctx.stroke();
    ctx.fillStyle='rgba(50,36,14,.5)';ctx.fillRect(7,-26,2.4,26);ctx.fillRect(19,-26,2.4,26);ctx.fillStyle='rgba(255,240,180,.12)';ctx.fillRect(0,-26,28,2);ctx.strokeStyle=EDGE;ctx.strokeRect(0,-26,28,26);},
  cart:t=>{ctx.strokeStyle=shade('#7a7e80',t);ctx.lineWidth=1;ctx.beginPath();for(let u=0;u<=26;u+=4){ctx.moveTo(u,-30);ctx.lineTo(u+2,-6);}for(let v=-30;v<=-6;v+=6){ctx.moveTo(0,v);ctx.lineTo(28,v);}ctx.stroke();ell(4,-2,2.6,2.6,0,'#1c1c1c');ell(24,-2,2.6,2.6,0,'#1c1c1c');},
};
// per piece: [depth along the barricade, height, thickness, base colour] used for the solid top and end faces
const PBOX={planks:[27,46,7,'#5a4430'],door:[24,50,8,'#5e584e'],table:[26,34,22,'#4e3a2a'],mattress:[25,38,14,'#7a7462'],shelf:[26,34,18,'#43352a'],fridge:[22,50,22,'#9a978a'],
  pew:[30,38,16,'#3a2b20'],crate:[24,26,24,'#5e4a30'],pallet:[27,22,24,'#665538'],drum:[18,30,0,'#5a4030'],cabinet:[20,38,20,'#54585c'],sandbag:[30,22,0,''],hay:[28,26,22,'#7a6638'],tires:[22,30,0,''],cart:[28,30,0,'']};
function drawPiece(p,frac){
  if(frac<=0||p.k>frac)return;
  const s=SY(p.y),x=bxAt(p.y)+p.ox*s,dmg=p.k>frac-.14,k=bslope(),B=PBOX[p.t],tone=Math.round((p.v-.5)*22);
  const P=(u,v)=>[x+s*k*u,p.y+s*(u+v)];
  if(B[2]){ // solid block behind the visible face: shadow, top, near end
    const D=B[0],H=B[1],T=B[2]*s,c=shade(B[3],tone);
    let a=P(0,0),b=P(D,0);poly([[a[0],a[1]],[b[0],b[1]],[b[0]+T+6*s,b[1]+3*s],[a[0]+T+6*s,a[1]+3*s]],'rgba(0,0,0,.35)');
    a=P(0,-H);b=P(D,-H);poly([[a[0],a[1]],[b[0],b[1]],[b[0]+T,b[1]],[a[0]+T,a[1]]],shade(c,16),EDGE);
    const e0=P(D,0),e1=P(D,-H);poly([[e0[0],e0[1]],[e1[0],e1[1]],[e1[0]+T,e1[1]],[e0[0]+T,e0[1]]],shade(c,-22),EDGE);
    ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(e1[0],e1[1]+3*s,T,1.2);
  }
  ctx.save();ctx.translate(x,p.y);ctx.scale(s,s);ctx.transform(k,1,0,1,0,0);
  if(!B[2]){ctx.fillStyle='rgba(0,0,0,.4)';ctx.fillRect(-3,-2,34,5);}
  if(dmg){ctx.translate(12,0);ctx.rotate((p.v-.5)*.2);ctx.translate(-12,0);}
  PIECES[p.t](tone,p);
  ctx.fillStyle='rgba(0,0,0,.22)';ctx.fillRect(-1,-3,B[0]+2,3);
  if(dmg){ctx.strokeStyle='rgba(12,8,5,.75)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(6,-34);ctx.lineTo(10,-24);ctx.lineTo(7,-15);ctx.lineTo(11,-8);ctx.stroke();}
  ctx.restore();
}

function drawTurret(x,y,tm){ctx.save();ctx.translate(x,y);ell(0,0,12,3,0,'rgba(0,0,0,.4)');ctx.strokeStyle='#2a2c2c';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(0,-14);ctx.lineTo(8,0);ctx.moveTo(0,-14);ctx.lineTo(0,2);ctx.stroke();
  poly([[-7,-20],[5,-21],[7,-13],[-6,-12]],'#4a4e46',EDGE);ctx.fillStyle='#22262a';ctx.fillRect(-26,-18,22,3.4);ctx.fillStyle='#d8a040';ctx.fillRect(-27,-18.6,3,4.6);ctx.fillStyle=Math.sin(tm*8)>0?'#c8402e':'#5a2a22';ctx.fillRect(2,-19,2.4,2.4);ctx.restore();}
function drawFortLines(){
  const a=[bxAt(LANE_T-10)-18,LANE_T-10],b=[bxAt(LANE_B+10)-18,LANE_B+10];ctx.save();
  if(N.forts.includes('wire')){ctx.strokeStyle='rgba(190,190,180,.85)';ctx.lineWidth=1.1;ctx.beginPath();for(let i=0;i<=26;i++){const f=i/26,x=a[0]+(b[0]-a[0])*f+(i%2?4:-4),y=a[1]+(b[1]-a[1])*f;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();
    ctx.strokeStyle='rgba(150,150,140,.8)';ctx.beginPath();for(let i=0;i<26;i++){const f=(i+.5)/26,x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f;ctx.moveTo(x-3,y-2);ctx.lineTo(x+3,y+2);ctx.moveTo(x-3,y+2);ctx.lineTo(x+3,y-2);}ctx.stroke();}
  if(N.fence){const t=performance.now()/90;ctx.strokeStyle='rgba(120,190,255,'+(.5+.3*Math.sin(t))+')';ctx.lineWidth=1.6;ctx.beginPath();for(let i=0;i<=30;i++){const f=i/30,x=a[0]+(b[0]-a[0])*f+4+Math.sin(t+i)*2,y=a[1]+(b[1]-a[1])*f+Math.cos(t*1.3+i*2)*2;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();}
  ctx.restore();}
