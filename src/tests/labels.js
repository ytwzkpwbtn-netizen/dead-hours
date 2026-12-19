// Counts overlapping labels on the county map across many generated worlds.  node tests/labels.js [worlds]
const {dh,step}=require('./harness');const N=+process.argv[2]||150;
const ov=(a,b)=>{const w=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),h=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);return w>3&&h>3;};
let nn=0,nt=0,tt=0,nc=0,oob=0,worlds=0,bad=0;
for(let k=0;k<N;k++){dh.state='menu';dh.newGame();const G=dh.G;
  // visit from a few different towns so every layer gets checked
  const stops=[0,1,2,3];for(const lay of stops){const nodes=G.world.nodes.filter(n=>n.layer===lay);if(!nodes.length)continue;const n=nodes[k%nodes.length];G.at=n.id;if(!G.visited.includes(n.id))G.visited.push(n.id);
    dh.G.ui=null;dh.state='day';dh.openWorld();step(2);const L=dh.WM.last;if(!L)continue;worlds++;let b=0;
    for(let i=0;i<L.names.length;i++){for(let j=i+1;j<L.names.length;j++)if(ov(L.names[i],L.names[j])){nn++;b++;}
      for(const t of L.toks)if(ov(L.names[i],t)){nt++;b++;}
      L.obs.forEach((o,ix)=>{if(ix!==L.names[i].n.id&&ov(L.names[i],o)){nc++;b++;}});
      const m=L.names[i];if(m.x<L.bd.x-2||m.x+m.w>L.bd.x+L.bd.w+2||m.y<L.bd.y-2||m.y+m.h>L.bd.y+L.bd.h+2)oob++;}
    for(let i=0;i<L.toks.length;i++)for(let j=i+1;j<L.toks.length;j++)if(ov(L.toks[i],L.toks[j])){tt++;b++;}
    if(b)bad++;}}
console.log('maps',worlds,'| name/name',nn,'name/token',nt,'token/token',tt,'name/other town',nc,'off-map',oob,'| maps with any overlap',bad+' ('+Math.round(bad/worlds*100)+'%)');
