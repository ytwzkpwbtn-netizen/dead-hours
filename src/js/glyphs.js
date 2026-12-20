/* ---------- small drawn symbols for the maps (replaces letter codes) + shared label placement ---------- */
function ovArea(a,b){const w=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),h=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);return w>0&&h>0?w*h:0;}
// pick the candidate rectangle that overlaps the least. obs: [{x,y,w,h,wt}], bounds: {x,y,w,h}
function placeRank(cands,obs,bd,idxW){
  const out=[];
  cands.forEach((c0,i)=>{const c={x:clamp(c0.x,bd.x,Math.max(bd.x,bd.x+bd.w-c0.w)),y:clamp(c0.y,bd.y,Math.max(bd.y,bd.y+bd.h-c0.h)),w:c0.w,h:c0.h};let cost=i*(idxW||.6)+(Math.abs(c.x-c0.x)+Math.abs(c.y-c0.y))*.5;for(const o of obs)cost+=ovArea(c,o)*(o.wt||1);
    const oo=Math.max(0,bd.x-c.x)+Math.max(0,c.x+c.w-(bd.x+bd.w))+Math.max(0,bd.y-c.y)+Math.max(0,c.y+c.h-(bd.y+bd.h));cost+=oo*90;out.push({c,cost});});
  out.sort((a,b)=>a.cost-b.cost);return out;
}
// pick the candidate rectangle that overlaps the least. obs: [{x,y,w,h,wt}], bounds: {x,y,w,h}
function placeRect(cands,obs,bd,idxW){return placeRank(cands,obs,bd,idxW)[0].c;}
function skull(x,y,r,col,eye){
  ctx.save();ctx.translate(x,y);ctx.fillStyle=col;ctx.beginPath();ctx.arc(0,-r*.2,r*.8,Math.PI,0);ctx.lineTo(r*.62,r*.5);ctx.lineTo(r*.3,r*.5);ctx.lineTo(r*.3,r*.85);ctx.lineTo(-r*.3,r*.85);ctx.lineTo(-r*.3,r*.5);ctx.lineTo(-r*.62,r*.5);ctx.closePath();ctx.fill();
  ctx.fillStyle=eye||'#e8dcc0';ctx.beginPath();ctx.arc(-r*.32,-r*.15,r*.22,0,7);ctx.arc(r*.32,-r*.15,r*.22,0,7);ctx.fill();ctx.restore();
}
function skulls(x,y,n,r,col,eye,total){ // a row centred on x, with dim ones up to total
  const gap=r*2.1,t=total||n,x0=x-(t-1)*gap/2;for(let i=0;i<t;i++)skull(x0+i*gap,y,r,i<n?col:'rgba(60,40,24,.22)',eye);
}
const TAGCOL={market:'#a9792a',quarantine:'#8f8a22',haven:'#4b7647',depot:'#4f5a64',hospital:'#e9e1cf',bunker:'#5a4a3a',lair:'#9a2218'};
function tagBadge(tag,x,y,r){
  ctx.save();ctx.translate(x,y);const k=r/7;ctx.scale(k,k);
  ctx.fillStyle=TAGCOL[tag]||'#444';ctx.beginPath();ctx.arc(0,0,7,0,7);ctx.fill();ctx.strokeStyle='rgba(30,20,10,.85)';ctx.lineWidth=1;ctx.stroke();
  const L='#f3e9d0';ctx.fillStyle=L;ctx.strokeStyle=L;ctx.lineWidth=1.3;ctx.lineJoin='round';ctx.lineCap='round';
  switch(tag){
    case'market':ctx.beginPath();ctx.moveTo(-4.5,-1);ctx.lineTo(-3.2,-4.2);ctx.lineTo(3.2,-4.2);ctx.lineTo(4.5,-1);ctx.closePath();ctx.fill();ctx.fillRect(-3.6,-.4,7.2,4.4);ctx.fillStyle=TAGCOL.market;ctx.fillRect(-1,1,2,3);break;
    case'quarantine':ctx.beginPath();ctx.moveTo(0,-4.8);ctx.lineTo(4.6,3.4);ctx.lineTo(-4.6,3.4);ctx.closePath();ctx.stroke();ctx.beginPath();ctx.moveTo(0,-1.8);ctx.lineTo(0,.8);ctx.stroke();ctx.beginPath();ctx.arc(0,2.2,.5,0,7);ctx.fill();break;
    case'haven':ctx.beginPath();ctx.moveTo(-4.5,0);ctx.lineTo(0,-4.4);ctx.lineTo(4.5,0);ctx.lineTo(3.4,0);ctx.lineTo(3.4,4);ctx.lineTo(-3.4,4);ctx.lineTo(-3.4,0);ctx.closePath();ctx.fill();ctx.fillStyle=TAGCOL.haven;ctx.fillRect(-1,1,2,3);break;
    case'depot':ctx.strokeRect(-3.8,-3.4,7.6,6.8);ctx.beginPath();ctx.moveTo(-3.8,-3.4);ctx.lineTo(3.8,3.4);ctx.moveTo(3.8,-3.4);ctx.lineTo(-3.8,3.4);ctx.stroke();break;
    case'hospital':ctx.fillStyle='#b32a1e';ctx.fillRect(-1.6,-4.6,3.2,9.2);ctx.fillRect(-4.6,-1.6,9.2,3.2);break;
    case'bunker':ctx.beginPath();ctx.moveTo(-3.6,4.2);ctx.lineTo(-3.6,-.6);ctx.arc(0,-.6,3.6,Math.PI,0);ctx.lineTo(3.6,4.2);ctx.closePath();ctx.fill();ctx.fillStyle=TAGCOL.bunker;ctx.beginPath();ctx.arc(0,.8,1.2,0,7);ctx.fill();break;
    case'lair':ctx.restore();skull(x,y+.3,r*.62,L,TAGCOL.lair);return;
  }
  ctx.restore();
}
const ROADCOL={highway:'#4a4036',back:'#5a6a34',checkpoint:'#8a2a1e',trade:'#8a6a22',washed:'#3a5a78'};
function roadGlyph(type,x,y,s,col){
  ctx.save();ctx.translate(x,y);ctx.scale(s||1,s||1);col=col||ROADCOL[type]||'#333';ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=1.4;ctx.lineCap='round';ctx.lineJoin='round';
  switch(type){
    case'highway':ctx.beginPath();ctx.moveTo(-6,-3);ctx.lineTo(6,-3);ctx.moveTo(-6,3);ctx.lineTo(6,3);ctx.stroke();ctx.setLineDash([2.2,2]);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(6,0);ctx.stroke();break;
    case'back':ctx.beginPath();ctx.moveTo(-6,2);ctx.bezierCurveTo(-3,-5,0,5,3,-1);ctx.lineTo(6,-3);ctx.stroke();ctx.beginPath();ctx.arc(3,2.6,1.6,0,7);ctx.fill();break;
    case'checkpoint':ctx.fillRect(-6,-1.8,12,3.2);ctx.fillStyle='#f0e4c8';for(let i=-4;i<5;i+=4)ctx.fillRect(i-.8,-1.8,1.6,3.2);ctx.fillStyle=col;ctx.fillRect(-6,-4,1.6,8);ctx.fillRect(4.4,-4,1.6,8);break;
    case'trade':ctx.beginPath();ctx.arc(0,0,4.6,0,7);ctx.stroke();ctx.beginPath();ctx.moveTo(0,-2.4);ctx.lineTo(0,2.4);ctx.moveTo(-1.6,-1);ctx.lineTo(1.6,-1);ctx.moveTo(-1.6,1);ctx.lineTo(1.6,1);ctx.stroke();break;
    case'washed':for(const yy of[-3.2,0,3.2]){ctx.beginPath();ctx.moveTo(-6,yy);ctx.quadraticCurveTo(-3,yy-2.4,0,yy);ctx.quadraticCurveTo(3,yy+2.4,6,yy);ctx.stroke();}break;
  }
  ctx.restore();
}
function lootPips(x,y,tier,col){for(let i=0;i<5;i++){ctx.fillStyle=i<tier?col:'rgba(60,40,24,.22)';ctx.beginPath();ctx.arc(x+i*10,y,3.4,0,7);ctx.fill();}}
