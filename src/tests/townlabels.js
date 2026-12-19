// Overlaps between building labels on the town map.  node tests/townlabels.js [towns]
const {dh,step}=require('./harness');const N=+process.argv[2]||150;
const ov=(a,b)=>{const w=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),h=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);return w>3&&h>3;};
let ll=0,lb=0,oob=0,towns=0,bad=0;const kinds={};
for(let k=0;k<N;k++){dh.state='menu';dh.newGame();const G=dh.G;
  for(const n of G.world.nodes){if(Math.random()<.6)continue;G.at=n.id;G.town=dh.mk(n);G.tick=[];G.ui=null;G.evq=[];G.lvq=[];G.arrive=null;G.pendingBoon=0;dh.state='day';step(2);const L=dh.TL();if(!L)continue;towns++;let b=0;
    for(let i=0;i<L.labels.length;i++){for(let j=i+1;j<L.labels.length;j++)if(ov(L.labels[i],L.labels[j])){ll++;b++;}
      const lab=L.labels[i];if(lab.x<L.bd.x-1||lab.x+lab.w>L.bd.x+L.bd.w+1||lab.y<L.bd.y-1||lab.y+lab.h>L.bd.y+L.bd.h+1){oob++;b++;}}
    if(b){bad++;kinds[n.kind]=(kinds[n.kind]||0)+1;}}}
console.log('towns',towns,'| label/label overlaps',ll,'off-map',oob,'| towns with a problem',bad+' ('+Math.round(bad/towns*100)+'%)',JSON.stringify(kinds));
