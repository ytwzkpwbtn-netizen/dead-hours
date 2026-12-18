const {dh,step}=require("./harness");
dh.state='menu';dh.newGame();step(2);const G=dh.G;G.day=+process.argv[2]||2;G.barLvl=4;G.ammo={p:47,s:41,r:0};G.owned=['pistol','shotgun'];G.slots=['shotgun','pistol'];G.surv=[{n:'You',hp:100,max:100},{n:'Sam',hp:100,max:100}];dh.startNight();
for(let t=0;t<60*90&&dh.state==='night';t++){const n0=dh.N;if(n0&&n0.zs.length){const z=n0.zs.reduce((b,q)=>q.y>b.y?q:b,n0.zs[0]);dh.setBot({ax:z.x,ay:z.y,fire:true,fix:n0.bar<n0.barMax*.6});}step(1);const n=dh.N;if(!n)break;
  if(t%300===0)console.log((t/60).toFixed(0)+'s','bar',Math.round(n.bar),'zs',n.zs.length,'kills',n.kills,'spawned',n.spawned+'/'+n.total,'ammo',G.ammo.p,'mag',JSON.stringify(n.mags),'hp',n.units.map(u=>Math.round(u.s.hp)).join('/'),'atk',n.zs.filter(z=>z.atk).length);}
console.log(dh.state);
