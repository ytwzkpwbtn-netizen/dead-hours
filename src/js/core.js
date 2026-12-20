'use strict';
const VERSION='0.9.4';
const SAVE_KEY='deadhours_v6';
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
window.addEventListener('resize',()=>{resize();if(typeof LASTSIG!=='undefined')LASTSIG='';});resize();

/* ---------- palette + drawing helpers ---------- */
const FONT="'DH Type','Special Elite','Courier New',monospace";
const C={bg:'#0c0e10',panel:'#171b1e',panel2:'#20262a',line:'#3c464c',amber:'#d2a04e',red:'#b4442f',green:'#7f9d5c',txt:'#e6e0d2',dim:'#8d959a',ink:'#0b0908'};
let btns=[];

/* ---------- persistent state ---------- */
let M={best:0,wins:0,runs:0,mute:false};
let G=null,N=null,state='menu',stateT=0,hasSave=false,BOT=null;
const ptrs=new Map();
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify({M,run:(G&&G.alive&&state!=='over'&&state!=='win'&&state!=='night')?G:null}));}catch(e){}}
function loadSave(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(s){Object.assign(M,s.M||{});if(s.run&&s.run.town&&s.run.world&&s.run.alive){G=s.run;hasSave=true;}}}catch(e){}}
let FADE=0;
function setState(s){if(s!==state){FADE=.28;if(state==='night')ambStop();}state=s;stateT=0;}

/* ---------- input ---------- */
function ptr(e){return{x:(e.clientX-OXp)/SC,y:(e.clientY-OYp)/SC};}
function hitBtn(p){for(let i=btns.length-1;i>=0;i--){const b=btns[i];if(p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h){if(b.map){audioInit();mapTap(p);return true;}if(!b.dis){audioInit();PRESS={x:b.x,y:b.y,t:performance.now()};b.fn();}return true;}}return false;}
cv.addEventListener('pointerdown',e=>{e.preventDefault();audioInit();const q=ptr(e),p={id:e.pointerId,x:q.x,y:q.y,role:null};ptrs.set(e.pointerId,p);onDown(p);});
cv.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;const q=ptr(e);p.x=q.x;p.y=q.y;});
const upH=e=>{const p=ptrs.get(e.pointerId);if(!p)return;onUp(p);ptrs.delete(e.pointerId);};
cv.addEventListener('pointerup',upH);cv.addEventListener('pointercancel',upH);
document.addEventListener('visibilitychange',()=>{if(AC){try{document.hidden?AC.suspend():AC.resume();}catch(e){}}if(document.hidden&&state==='night'&&N)N.paused=true;if(document.hidden)persist();});
