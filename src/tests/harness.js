// Shared headless harness: loads ../../index.html with a stubbed DOM/canvas (landscape 844x390)
const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','..','index.html'),'utf8');
const code=html.match(/<script>([\s\S]*)<\/script>/)[1].replace(/if\('serviceWorker'[^\n]*\n?/,'');
const noop=()=>{};
const ctxP=()=>new Proxy({},{get:(t,k)=>{if(k in t)return t[k];if(k==='createRadialGradient'||k==='createLinearGradient')return()=>({addColorStop:noop});if(k==='measureText')return s=>({width:String(s).length*6});if(k==='createImageData')return(w,h)=>({data:new Uint8ClampedArray(w*h*4)});return noop;},set:(t,k,v)=>{t[k]=v;return true;}});
const mkC=()=>{const c={width:0,height:0,style:{},addEventListener:noop};const x=ctxP();c.getContext=()=>x;return c;};const cv=mkC();
global.window=global;global.innerWidth=844;global.innerHeight=390;global.devicePixelRatio=2;
global.document={getElementById:()=>cv,createElement:()=>mkC(),addEventListener:noop,hidden:false};
global.getComputedStyle=()=>({paddingLeft:'47px',paddingRight:'47px'});
const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v;}};
let raf=null;global.requestAnimationFrame=f=>{raf=f;};global.addEventListener=noop;
global.performance={now:()=>Date.now()};global.location={protocol:'https:'};global.navigator={};
(0,eval)(code);
const dh=window.__dh;let ts=0;
function step(n){for(let i=0;i<(n||1);i++){ts+=16.7;const f=raf;raf=null;f(ts);}}
module.exports={dh,step};
