// Seconds until the first zombie reaches the barricade, and how many are in the room at the start.  node tests/pacing.js
const {dh}=require('./harness');
for(const diff of[0,.5,1,1.9,2.6]){let first=[],pre=[];
  for(let r=0;r<12;r++){dh.state='menu';dh.newGame();const G=dh.G;G.town.diff=diff;dh.toPrep();dh.startNight();const N=dh.N;N.banner=0;pre.push(N.zs.length);let t=0;
    for(;t<60*30&&dh.N&&!dh.N.zs.some(z=>z.atk);t++){dh.setBot({ax:300,ay:300,fire:false});dh.update(1/30);}first.push(t/30);}
  const avg=a=>(a.reduce((x,y)=>x+y,0)/a.length).toFixed(1);console.log('diff',diff,'| first contact after',avg(first),'s (max',Math.max(...first).toFixed(0)+') | zombies in room at start',avg(pre));}
