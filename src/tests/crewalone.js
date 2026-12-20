// Can the crew win early nights with the player not shooting at all?  node tests/crewalone.js [runs]
// Also: how a lone player (average aim, pistol + early gun) does on the same nights.
const {dh}=require('./harness');const runs=+process.argv[2]||12;
const mk=(n,c)=>({n,cls:c,xp:0,lv:1,ups:[],wound:0,perks:[],sk:1,jk:1,pn:1,hair:'#222'});
function night(diff,crew,crewGun,playerFires,youGun,skill){
  dh.state='menu';dh.newGame();const G=dh.G;G.town.diff=diff;G.town.dang=1;G.town.tags=[];G.noise=0;G.crew=crew.map((c,i)=>mk('C'+i,c));
  G.weapons=['pistol'];if(crewGun)G.weapons.push(crewGun);if(youGun&&youGun!==crewGun)G.weapons.push(youGun);G.ammo=200;G.placed=[];G.traps={bear:0,mine:0,gas:0,wire:0};
  G.load.you=[youGun||null,null];G.load.crew={};crew.forEach((c,i)=>G.load.crew[i]=crewGun||null);G.bar=Math.round(G.town.barMax*.6);
  dh.toPrep();G.load.you=[youGun||null,null];G.load.crew={};crew.forEach((c,i)=>G.load.crew[i]=crewGun||null);dh.startNight();const N=dh.N;N.banner=0;let t=0;
  while(dh.state==='night'&&t++<40000){const n=dh.N;if(playerFires&&n&&n.zs.length){if(!n._z||n._z.dead||t%10===0)n._z=n.zs.reduce((a,q)=>q.x>a.x?q:a,n.zs[0]);const z=n._z,h=dh.zHead(z),sd=(1-skill)*30;dh.setBot({ax:h[0]+(Math.random()-.5)*sd*2,ay:h[1]+2*z.s+(Math.random()-.5)*sd*2,fire:true,tap:t%(+process.env.TAPF||8)===0});}else dh.setBot({ax:300,ay:300,fire:false});dh.update(1/30);}
  dh.setBot(null);return dh.state!=='over'?(dh.G?dh.G.bar:0):-1;}
for(const diff of[0,.5,1]){
  const res=(label,f)=>{let w=0,b=0;for(let r=0;r<runs;r++){const x=f();if(x>=0){w++;b+=x;}}console.log('diff',diff,label.padEnd(40),'wins',w+'/'+runs,w?'bar left '+Math.round(b/w):'');};
  res('1 companion (pistol), player idle',()=>night(diff,['soldier'],null,false));
  res('1 companion (shotgun), player idle',()=>night(diff,['soldier'],'shotgun',false));
  res('2 companions (pistol), player idle',()=>night(diff,['soldier','medic'],null,false));
  res('player alone, pistol, avg aim',()=>night(diff,[],null,true,null,.5));
  res('player + 1 companion (pistols), avg aim',()=>night(diff,['soldier'],null,true,null,.5));
}
