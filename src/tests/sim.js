// Headless balance sim. Usage: node tests/sim.js [maxDays] [bot] [runs]
const {dh,step}=require('./harness');
const maxDays=+process.argv[2]||10,mode=process.argv[3]||'bot',runs=+process.argv[4]||1,verbose=runs===1;
let errs=0;
function safe(fn){try{fn();}catch(e){errs++;console.log('ERR',e.stack.split('\n').slice(0,4).join('\n'));}}
step(3);
for(const s of['menu','help']){dh.state=s;safe(()=>step(3));}
function bestSlots(G){const rank=['rifle','smg','shotgun','pistol'];const ak={rifle:'r',smg:'p',shotgun:'s',pistol:'p'};const have=rank.filter(w=>G.owned.includes(w)&&(G.ammo[ak[w]]>=8||w==='pistol'));G.slots[0]=have[0];G.slots[1]=have[1]||null;if(!G.slots[1]&&G.slots[0]!=='pistol')G.slots[1]='pistol';}
function runOnce(){
  dh.state='menu';dh.newGame();step(2);const log=[];let guard=0;
  while(dh.state!=='over'&&dh.G.day<=maxDays&&guard++<200000){
    const G=dh.G;
    if(dh.state==='day'){
      safe(()=>step(2));
      if(mode==='bot'){
        const order=[6,7,5,0,1,4,2,3];let acts=0;
        while(G.hour<18&&dh.state==='day'&&acts++<30){
          if(G.wood>=8+4*G.barLvl&&G.barLvl<5&&G.wood>14){dh.doFortify();continue;}
          let want=null;if(G.food<G.surv.length*2)want=[1,0,3,4][Math.floor(Math.random()*4)];
          else if(G.ammo.p+G.ammo.s+G.ammo.r<60+G.day*15){const c=[6,7,3].filter(i=>G.stock[i]>.3);if(c.length)want=c[Math.floor(Math.random()*c.length)];}
          if(want===null){if(G.wood<14+G.barLvl*4&&G.barLvl<5)want=2;else{const best=order.filter(i=>G.stock[i]>.3);want=best.length?best[Math.floor(Math.random()*Math.min(4,best.length))]:3;}}
          dh.startSearch(want);for(let k=0;k<60&&G.busy;k++)step(1);
        }
        for(const s of G.surv)if(s.hp<50&&G.med>0){G.med--;s.hp=Math.min(100,s.hp+50);}
        if(dh.state==='day')bestSlots(G);
      }
      if(dh.state==='day')dh.startNight();
    }else if(dh.state==='night'){
      let t=0,minBar=1e9,maxZ=0,a0=0;
      while(dh.state==='night'&&t++<60*400){const n=dh.N;if(!n)break;minBar=Math.min(minBar,n.bar/n.barMax);maxZ=Math.max(maxZ,n.zs.length);let ax=200,ay=100;
        if(n.zs.length){const z=n.zs.reduce((b,q)=>q.y>b.y?q:b,n.zs[0]);ax=z.x;ay=z.y;}
        dh.setBot({ax,ay,fire:n.zs.length>0,fix:n.bar<n.barMax*.6});safe(()=>step(1));}
      dh.setBot(null);if(verbose)log.push('  night '+dh.G.day+' minBar '+minBar.toFixed(2)+' maxZ '+maxZ+' secs '+(t/60).toFixed(0)+' state '+dh.state);
    }else if(dh.state==='dawn'){safe(()=>step(3));const G2=dh.G;log.push('day '+(G2.day-1)+' food '+G2.food+' ammo '+JSON.stringify(G2.ammo)+' surv '+G2.surv.map(s=>Math.round(s.hp)).join('/')+' bar'+G2.barLvl+' '+G2.owned.join());dh.state='day';}
    else break;
  }
  if(verbose)console.log(log.join('\n'));
  return dh.state==='win'?99:dh.G.day;
}
const res=[];for(let r=0;r<runs;r++)res.push(runOnce());
res.sort((a,b)=>a-b);
console.log('days reached per run:',res.join(','),'median',res[Math.floor(res.length/2)],'errs',errs);
