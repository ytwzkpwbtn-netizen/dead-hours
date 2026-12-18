// Is the final night winnable with a decent kit? node tests/final.js [kit]
const {dh,step}=require('./harness');
const kits={good:{p:150,s:50,r:40,slots:['rifle','shotgun'],bar:5},ok:{p:100,s:30,r:24,slots:['smg','shotgun'],bar:4},poor:{p:70,s:0,r:0,slots:['pistol',null],bar:3}};
for(const name of Object.keys(kits)){let wins=0;const R=6;
 for(let r=0;r<R;r++){const k=kits[name];dh.state='menu';dh.newGame();step(2);const G=dh.G;G.day=10;G.barLvl=k.bar;G.ammo={p:k.p,s:k.s,r:k.r};G.owned=['pistol','shotgun','smg','rifle'];G.slots=k.slots.slice();G.wood=40;
  G.surv=[{n:'You',hp:100,max:100},{n:'Sam',hp:100,max:100},{n:'Mara',hp:100,max:100}];dh.startNight();
  for(let t=0;t<60*400&&dh.state==='night';t++){const n=dh.N;if(n&&n.zs.length){const z=n.zs.reduce((b,q)=>q.y>b.y?q:b,n.zs[0]);dh.setBot({ax:z.x,ay:z.y,fire:true,fix:n.bar<n.barMax*.6});}else dh.setBot({ax:200,ay:100,fire:false,fix:true});step(1);}
  dh.setBot(null);if(dh.state==='win')wins++;}
 console.log(name,'wins',wins+'/'+R);}
