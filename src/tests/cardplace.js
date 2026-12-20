// How much does the trip card cover?  node tests/cardplace.js [worlds]
const {dh,step}=require('./harness');const N=+process.argv[2]||60;
const ov=(a,b)=>{const w=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),h=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);return w>2&&h>2;};
let cases=0,nodes=0,names=0,toks=0,hereHit=0,destHit=0,sum=0,worst=0;
for(let k=0;k<N;k++){dh.state='menu';dh.newGame();const G=dh.G;
  for(const lay of[0,1,2,3,4]){const ns=G.world.nodes.filter(n=>n.layer===lay);const n=ns[k%ns.length];G.at=n.id;if(!G.visited.includes(n.id))G.visited.push(n.id);
    const outs=G.world.edges.filter(e=>e.a===n.id);for(const e of outs){G.sel=e.b;G.ui=null;dh.state='day';dh.openWorld();G.sel=e.b;step(2);const C=dh.WM.card,L=dh.WM.last;if(!C||!L)continue;cases++;
      let c=0;for(const o of L.obs)if(ov(C,o)){nodes++;c++;}for(const m of L.names){if(ov(C,m)){names++;c++;if(m.n.id===n.id)hereHit++;if(m.n.id===e.b)destHit++;}}for(const q of L.toks)if(ov(C,q)){toks++;c++;}
      sum+=c;worst=Math.max(worst,c);}}}
console.log('cases',cases,'| per card, avg things covered',(sum/cases).toFixed(2),'(towns',(nodes/cases).toFixed(2),'names',(names/cases).toFixed(2),'road tokens',(toks/cases).toFixed(2)+') worst',worst,'| covers current town name',hereHit,'destination name',destHit);
