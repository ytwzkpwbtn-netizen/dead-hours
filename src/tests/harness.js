// Shared headless harness: loads ../../index.html with stubbed DOM/canvas
const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','..','index.html'),'utf8');
const code=html.match(/<script>([\s\S]*)<\/script>/)[1].replace(/if\('serviceWorker'[^\n]*\n?/,'');
const noop=()=>{};
const ctxP=()=>new Proxy({},{get:(t,k)=>{if(k in t)return t[k];if(k==='createRadialGradient'||k==='createLinearGradient')return()=>({addColorStop:noop});if(k==='measureText')return s=>({width:String(s).length*7});return noop;},set:(t,k,v)=>{t[k]=v;return true;}});
const cv={width:0,height:0,style:{},getContext:ctxP,addEventListener:noop};
global.window=global;global.innerWidth=390;global.innerHeight=800;global.devicePixelRatio=2;
global.document={getElementById:()=>cv,addEventListener:noop,hidden:false};
global.getComputedStyle=()=>({paddingTop:'47px',paddingBottom:'34px'});
const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v;}};
let raf=null;global.requestAnimationFrame=f=>{raf=f;};global.addEventListener=noop;
global.performance={now:()=>Date.now()};global.location={protocol:'https:'};global.navigator={};
(0,eval)(code);
const dh=window.__dh;let ts=0;
function step(n){for(let i=0;i<(n||1);i++){ts+=16.7;const f=raf;raf=null;f(ts);}}

module.exports={dh,step};
