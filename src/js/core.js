'use strict';
const VERSION='0.4';
const SAVE_KEY='deadhours_v3';
/* ---------- helpers ---------- */
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),clamp=(v,a,b)=>v<a?a:v>b?b:v,pick=a=>a[Math.floor(Math.random()*a.length)];
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const cv=document.getElementById('c');let ctx=cv.getContext('2d');
function makeCanvas(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
/* draw into an offscreen canvas using the same drawing functions (logical units scaled by k) */
function withCtx(c,k,fn){const old=ctx;ctx=c.getContext('2d');ctx.save();ctx.setTransform(k,0,0,k,0,0);try{fn();}finally{ctx.restore();ctx=old;}}
let VW=800,VH=400,SC=1,OXp=0,OYp=0,DPR=1,PADL=14,PADR=14,PORTRAIT=false;
function resize(){
  const W=window.innerWidth,H=window.innerHeight;DPR=Math.min(window.devicePixelRatio||1,2);
  PORTRAIT=H>W*1.05;VH=400;VW=clamp(W/H*400,640,900);SC=Math.min(W/VW,H/VH);
  OXp=(W-VW*SC)/2;OYp=(H-VH*SC)/2;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);
  let l=0,r=0;try{const cs=getComputedStyle(document.getElementById('sa'));l=parseFloat(cs.paddingLeft)||0;r=parseFloat(cs.paddingRight)||0;}catch(e){}
  PADL=Math.max(14,(l-OXp)/SC+8);PADR=Math.max(14,(r-OXp)/SC+8);
}
window.addEventListener('resize',resize);resize();

/* ---------- palette + drawing helpers ---------- */
const FONT='"Avenir Next Condensed","DIN Condensed","Arial Narrow","Roboto Condensed",Impact,sans-serif';
const C={bg:'#0c0e10',panel:'#171b1e',panel2:'#20262a',line:'#3c464c',amber:'#d2a04e',red:'#b4442f',green:'#7f9d5c',txt:'#e6e0d2',dim:'#8d959a',ink:'#0b0908'};
function T(s,x,y,sz,col,al,wt){ctx.font=(wt||'bold')+' '+sz+'px '+FONT;ctx.textAlign=al||'left';ctx.textBaseline='middle';ctx.fillStyle=col||C.txt;ctx.fillText(s,x,y);}
function TS(s,x,y,sz,col,al){ctx.font='bold '+sz+'px '+FONT;ctx.textAlign=al||'left';ctx.textBaseline='middle';const o=Math.max(1,sz/18);ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillText(s,x+o,y+o*1.4);ctx.fillStyle=col||C.txt;ctx.fillText(s,x,y);}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function bar(x,y,w,h,f,col,bg){rr(x,y,w,h,h/2);ctx.fillStyle=bg||'#0a0c0e';ctx.fill();if(f>0){rr(x,y,Math.max(h,w*clamp(f,0,1)),h,h/2);ctx.fillStyle=col;ctx.fill();}}
let btns=[];
function btn(x,y,w,h,label,fn,o){o=o||{};btns.push({x,y,w,h,fn,dis:o.dis});
  rr(x,y,w,h,8);const g=ctx.createLinearGradient(0,y,0,y+h);
  if(o.dis){g.addColorStop(0,'#181d21');g.addColorStop(1,'#12161a');}else{g.addColorStop(0,o.c1||'#323c43');g.addColorStop(1,o.c2||'#222a30');}
  ctx.fillStyle=g;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=o.dis?'#252c31':(o.line||C.line);ctx.stroke();
  T(label,x+w/2,y+h/2+(o.sub?-7:1),o.sz||16,o.dis?'#5b656c':(o.tc||C.txt),'center');
  if(o.sub)T(o.sub,x+w/2,y+h/2+11,11,o.dis?'#475057':C.dim,'center','normal');}
function wrap(s,w,sz){ctx.font='normal '+sz+'px '+FONT;const out=[];let cur='';for(const wd of s.split(' ')){const t=cur?cur+' '+wd:wd;if(ctx.measureText(t).width>w&&cur){out.push(cur);cur=wd;}else cur=t;}out.push(cur);return out;}

/* ---------- audio ---------- */
let AC=null,NB=null;
function audioInit(){if(AC||(typeof M!=='undefined'&&M.mute))return;try{AC=new(window.AudioContext||window.webkitAudioContext)();const n=AC.sampleRate*0.5,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;NB=b;}catch(e){AC=null;}}
function tone(f,d,type,vol,slide){if(!AC||M.mute)return;try{const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f*slide),t+d);g.gain.setValueAtTime(vol||.06,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d);}catch(e){}}
function noise(d,vol,freq){if(!AC||M.mute||!NB)return;try{const t=AC.currentTime,s=AC.createBufferSource(),g=AC.createGain(),f=AC.createBiquadFilter();s.buffer=NB;f.type='lowpass';f.frequency.value=freq||2000;g.gain.setValueAtTime(vol||.1,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(AC.destination);s.start(t);s.stop(t+d);}catch(e){}}
const lastSfx={};
function sfx(k){const now=performance.now();if(lastSfx[k]&&now-lastSfx[k]<(k==='hit'||k==='bar'||k==='saw'?70:25))return;lastSfx[k]=now;
  switch(k){
    case'pistol':noise(.12,.12,3200);tone(190,.1,'square',.05,.4);break;
    case'revolver':noise(.2,.18,2400);tone(110,.18,'sawtooth',.07,.4);break;
    case'smg':noise(.07,.08,3600);tone(230,.05,'square',.03,.5);break;
    case'shotgun':noise(.3,.22,1800);tone(85,.22,'sawtooth',.08,.4);break;
    case'rifle':noise(.26,.18,4200);tone(130,.2,'sawtooth',.06,.35);break;
    case'bow':tone(300,.12,'triangle',.06,2.2);noise(.06,.04,5000);break;
    case'saw':noise(.1,.09,1400);tone(70,.08,'sawtooth',.05,1.2);break;
    case'boom':noise(.6,.3,900);tone(60,.5,'sawtooth',.12,.4);break;
    case'hit':tone(115,.05,'triangle',.05,.6);break;
    case'head':tone(260,.07,'triangle',.07,.5);break;
    case'kill':tone(90,.14,'sawtooth',.06,.4);break;
    case'reload':tone(500,.04,'square',.03);setTimeout(()=>tone(380,.05,'square',.03),130);break;
    case'bar':noise(.1,.07,500);break;
    case'trap':tone(200,.12,'square',.07,.3);noise(.1,.1,1500);break;
    case'tap':tone(620,.04,'square',.035);break;
    case'door':noise(.3,.08,700);break;
    case'find':tone(520,.08,'triangle',.06);setTimeout(()=>tone(780,.1,'triangle',.06),70);break;
    case'night':tone(110,.9,'sawtooth',.07,.6);break;
    case'dawn':tone(330,.25,'triangle',.07);setTimeout(()=>tone(440,.25,'triangle',.07),200);setTimeout(()=>tone(660,.4,'triangle',.07),400);break;
    case'bad':tone(160,.35,'sawtooth',.08,.5);break;
    case'groan':noise(.6,.035,380);tone(rnd(62,92),.7,'sawtooth',.022,.75);break;
    case'splinter':noise(.12,.06,1100);tone(150,.06,'triangle',.03,.5);break;
    case'scream':tone(420,.35,'sawtooth',.05,.5);break;
  }}

/* ---------- persistent state ---------- */
let M={best:0,wins:0,runs:0,mute:false};
let G=null,N=null,state='menu',stateT=0,hasSave=false,BOT=null;
const ptrs=new Map();
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify({M,run:(G&&G.alive&&state!=='over'&&state!=='win'&&state!=='night')?G:null}));}catch(e){}}
function loadSave(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(s){Object.assign(M,s.M||{});if(s.run&&s.run.town&&s.run.alive){G=s.run;hasSave=true;}}}catch(e){}}
let FADE=0;
function setState(s){if(s!==state)FADE=.28;state=s;stateT=0;}

/* ---------- input ---------- */
function ptr(e){return{x:(e.clientX-OXp)/SC,y:(e.clientY-OYp)/SC};}
function hitBtn(p){for(let i=btns.length-1;i>=0;i--){const b=btns[i];if(p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h){if(b.map){audioInit();mapTap(p);return true;}if(!b.dis){audioInit();b.fn();}return true;}}return false;}
cv.addEventListener('pointerdown',e=>{e.preventDefault();audioInit();const q=ptr(e),p={id:e.pointerId,x:q.x,y:q.y,role:null};ptrs.set(e.pointerId,p);onDown(p);});
cv.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;const q=ptr(e);p.x=q.x;p.y=q.y;});
const upH=e=>{const p=ptrs.get(e.pointerId);if(!p)return;onUp(p);ptrs.delete(e.pointerId);};
cv.addEventListener('pointerup',upH);cv.addEventListener('pointercancel',upH);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='night'&&N)N.paused=true;if(document.hidden)persist();});
