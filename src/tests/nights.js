// Isolated night tests: node tests/nights.js <runs> <skill> [bossKey|normal] [diff] [extra JSON]
const {dh}=require('./harness');
const runs=+process.argv[2]||20,skill=+process.argv[3]||.5,boss=process.argv[4]||'butcher',diffArg=process.argv[5]?+process.argv[5]:null,tagsArg=process.argv[6]||'';
function setup(){
  dh.state='menu';dh.newGame();const G=dh.G;const node=G.world.nodes.find(n=>boss==='harbor'?n.final:n.layer===(boss==='butcher'?2:boss==='choir'?3:2));
  node.boss=boss==='normal'?null:boss;node.tags=tagsArg?tagsArg.split('+'):[];if(boss==='normal'&&!tagsArg)node.tags=[];
  if(diffArg!==null)node.diff=diffArg;node.dang=({harbor:3,choir:3,butcher:2,normal:2})[boss]||2;if(tagsArg.includes('quarantine'))node.dang=3;
  G.at=node.id;G.town=dh.mk(node);G.bar=G.town.barMax;
  const mk=(n,c)=>({n,cls:c,xp:0,lv:1,ups:[],wound:0,perks:['quick'],sk:1,jk:1,pn:1,hair:'#222'});
  G.crew=[mk('A','soldier'),mk('B','medic'),mk('C','marksman')];
  G.weapons=['pistol','ak','shotgun','m4','rifle'];for(const id of G.weapons)G.cond[id]=100;G.ammo=boss==='harbor'?420:300;G.mats=20;G.xs.molotov=0;
  dh.autoLoadout();G.placed=[];
  for(const [k,n] of [['mine',2],['bear',2],['gas',3]]){G.traps[k]=n;for(let i=0;i<n;i++){const y=dh.LANE_T+30+Math.random()*190;dh.placeTrap(k,dh.bxAt(y)-70-Math.random()*220,y);}}
  return G;
}
let wins=0,bars=[],ends=[],tt=[];
for(let r=0;r<runs;r++){
  const G=setup();dh.startNight();const N0=dh.N;let t=0,res='';
  while(dh.state==='night'&&t++<60000){const n=dh.N;
    if(n&&n.zs.length&&n.banner<=0){if(!n._z||n._z.dead||t%12===0){const b=n.zs.find(z=>z.boss&&!z.dead&&(z.x>40||t%4===0));n._z=(b&&Math.random()<.5)?b:n.zs.reduce((a,q)=>q.x>a.x?q:a,n.zs[0]);}
      const z=n._z,sd=(1-skill)*30,hd=dh.zHead(z),ax=hd[0]+(Math.random()-.5)*sd*2,ay=hd[1]+2*z.s+(Math.random()-.5)*sd*2;dh.setBot({ax,ay,fire:true,tap:(t%8===0)});}
    else dh.setBot({ax:300,ay:300,fire:false});
    dh.update(1/30);if(process.env.TRACE&&r===0&&t%90===0&&dh.N)console.log('t',(t/30).toFixed(0),'bar',dh.N.bar.toFixed(0),'zs',dh.N.zs.length,'kills',dh.N.kills,'/',dh.N.total,'bosses',dh.N.zs.filter(z=>z.boss).map(z=>z.boss+':'+z.hp.toFixed(0)).join(','),'types',JSON.stringify(dh.N.zs.reduce((a,z)=>{a[z.t]=(a[z.t]||0)+1;return a;},{})));}
  dh.setBot(null);const won=dh.state!=='over';if(won)wins++;tt.push(t/30);if(!won)ends.push((t/30).toFixed(0)+'s');
  if(won&&dh.G)bars.push(dh.G.bar);
}
console.log(boss,'diff',diffArg,tagsArg,'wins',wins+'/'+runs,'avg time',(tt.reduce((a,b)=>a+b,0)/tt.length).toFixed(0)+'s','| lost at',ends.join(' '),'| bar left avg',bars.length?(bars.reduce((a,b)=>a+b,0)/bars.length).toFixed(0):'-');
