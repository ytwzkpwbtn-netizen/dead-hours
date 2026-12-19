/* ---------- game data ---------- */
const DAYS_LIMIT=30,MAX_CREW=4,BASE_HOURS=6,CREW_HOURS=3,REPAIR_HP=6;
/* ---------- night-scene geometry: a 3/4 view into a room. y = depth, floor fills the screen ---------- */
const FT=96,VPY=-230,LANE_T=118,LANE_B=382;
function SY(y){return 1.18*(y-VPY)/(LANE_B-VPY);}
function VPX(){return VW*.42;}
function BXB(){return VW-222;}
function bxAt(y){return VPX()+(BXB()-VPX())*(y-VPY)/(VH-VPY);}   // barricade line recedes toward the vanishing point
function bslope(){return (BXB()-VPX())/(VH-VPY);}
// auto:true = holding fires continuously; otherwise one tap per shot. inf:true = never needs ammo from the pool
const WEAPONS={
  pistol:  {n:'Pistol',        tier:0,mag:12, dmg:19, rate:3.6,rel:1.1,rng:560,pel:1,spr:.022,pierce:1,auto:false,give:true, snd:'pistol',  kind:'pistol',len:15,inf:true},
  revolver:{n:'.357 Revolver', tier:1,mag:6,  dmg:62, rate:1.8,rel:2.4,rng:600,pel:1,spr:.012,pierce:1,auto:false,give:true, snd:'revolver',kind:'pistol',len:19},
  chainsaw:{n:'Chainsaw',      tier:1,mag:70, dmg:10, rate:13, rel:3.2,rng:82, pel:1,spr:.03, pierce:3,auto:true, give:false,snd:'saw',     kind:'saw',   len:26,melee:true,inf:true},
  shotgun: {n:'Pump Shotgun',  tier:2,mag:6,  dmg:12, rate:1.15,rel:2.6,rng:330,pel:8,spr:.15, pierce:1,auto:false,give:true, snd:'shotgun', kind:'long',  len:34},
  bow:     {n:'Compound Bow',  tier:2,mag:1,  dmg:85, rate:1.3,rel:.8, rng:700,pel:1,spr:.006,pierce:2,auto:false,give:false,snd:'bow',    kind:'bow',   len:26,inf:true},
  ump:     {n:'UMP-45',        tier:2,mag:25, dmg:9,  rate:9,  rel:1.8,rng:480,pel:1,spr:.06, pierce:1,auto:true, give:true, snd:'smg',     kind:'smg',   len:22},
  uzi:     {n:'Uzi',           tier:3,mag:32, dmg:11, rate:12, rel:1.7,rng:470,pel:1,spr:.07, pierce:1,auto:true, give:true, snd:'smg',     kind:'smg',   len:20},
  sawnoff: {n:'Sawn-off',      tier:3,mag:2,  dmg:13, rate:2.2,rel:1.9,rng:260,pel:7,spr:.2,  pierce:1,auto:false,give:true, snd:'shotgun', kind:'long',  len:24},
  rifle:   {n:'Hunting Rifle', tier:3,mag:5,  dmg:140,rate:.95,rel:2.8,rng:820,pel:1,spr:.004,pierce:2,auto:false,give:true, snd:'rifle',   kind:'long',  len:40},
  m4:      {n:'M4 Carbine',    tier:4,mag:30, dmg:15, rate:9.5,rel:2.0,rng:640,pel:1,spr:.04, pierce:1,auto:true, give:true, snd:'smg',     kind:'rifle', len:36},
  ak:      {n:'AK-47',         tier:4,mag:30, dmg:20, rate:10, rel:2.4,rng:640,pel:1,spr:.05, pierce:1,auto:true, give:true, snd:'rifle',   kind:'rifle', len:36},
  minigun: {n:'Minigun',       tier:5,mag:160,dmg:14, rate:24, rel:5.5,rng:620,pel:1,spr:.09, pierce:1,auto:true, give:false,snd:'smg',     kind:'mini',  len:40,ac:.2},
  rpg:     {n:'RPG',           tier:5,mag:1,  dmg:0,  rate:.8, rel:4.2,rng:900,pel:1,spr:0,   pierce:1,auto:false,give:true, snd:'boom',    kind:'rpg',   len:44,aoe:{r:95,d:420},ac:4},
};
const ZT={
  normal: {hp:44, sp:24, atk:1.1,dmg:1,sz:1,   lean:.2},
  runner: {hp:34, sp:70, atk:.9, dmg:1,sz:.98, lean:.42},
  dog:    {hp:20, sp:118,atk:.7, dmg:1,sz:.95, lean:0},
  fat:    {hp:180,sp:16, atk:1.5,dmg:2,sz:1.08,lean:.1},
  armored:{hp:100,sp:21, atk:1.1,dmg:1,sz:1.03,lean:.16,armor:.22},
};
// loot: [chance, min, max] per resource, plus chances of a survivor, weapon or traps. hint = map icon
const BT={
  house:   {n:'House',          h:[2,4],hint:'',    food:[.65,1,3], mats:[.45,1,2], ammo:[.3,3,8],  surv:.15,trap:.07,wp:.04},
  apt:     {n:'Apartments',     h:[4,5],hint:'surv',food:[.7,1,4],  mats:[.5,1,3],  ammo:[.35,4,10],surv:.3, trap:.08,wp:.06},
  corner:  {n:'Corner Store',   h:[2,3],hint:'food',food:[.95,2,5], mats:[.15,1,2], ammo:[.15,3,8], surv:.05,trap:.03},
  diner:   {n:'Diner',          h:[3,4],hint:'food',food:[.95,3,6], mats:[.2,1,2],               surv:.06,trap:.03},
  mart:    {n:'Supermarket',    h:[5,6],hint:'food',food:[1,5,10],  mats:[.3,1,2],  ammo:[.1,3,8],  surv:.1, trap:.05},
  hardware:{n:'Hardware Store', h:[3,5],hint:'mats',food:[.15,1,2], mats:[1,4,8],                          trap:.45},
  gun:     {n:'Gun Shop',       h:[3,4],hint:'ammo',                            ammo:[1,35,65], surv:.06,trap:.3, wp:.55},
  police:  {n:'Police Station', h:[5,5],hint:'ammo',food:[.3,1,3],              ammo:[.95,40,80],surv:.25,trap:.2, wp:.45},
  army:    {n:'Army Surplus',   h:[5,6],hint:'ammo',food:[.4,1,4],  mats:[.4,1,4],  ammo:[1,55,100],          trap:.45,wp:.6},
  gas:     {n:'Gas Station',    h:[2,3],hint:'gas', food:[.55,1,3], mats:[.4,1,2],  ammo:[.15,3,8],           trap:.45},
  farm:    {n:'Farmhouse',      h:[3,4],hint:'food',food:[.95,3,7],  mats:[.4,1,3],  ammo:[.3,3,8],  surv:.14,trap:.05,wp:.05},
  clinic:  {n:'Clinic',         h:[4,5],hint:'surv',food:[.35,1,2], mats:[.2,1,2],               surv:.45},
};
const TRAPS={bear:{n:'Bear Trap',n0:3},mine:{n:'Land Mine',n0:2},gas:{n:'Gas Cylinder',n0:4}};
// every survivor rolls 1-2 of these
const PERKS={
  carpenter:{n:'Carpenter',  d:'repairs go 50% further'},
  scavenger:{n:'Scavenger',  d:'+25% from every search'},
  forager:  {n:'Forager',    d:'+2 food when food is found'},
  tireless: {n:'Tireless',   d:'+1 hour every day'},
  frugal:   {n:'Light eater',d:'only eats every other day'},
  marksman: {n:'Marksman',   d:'shoots straighter, hits harder'},
  quick:    {n:'Quick hands',d:'reloads in half the time'},
  thrifty:  {n:'Thrifty',    d:'wastes less ammo'},
  tough:    {n:'Tough',      d:'shrugs off one deadly blow a night'},
  trapper:  {n:'Trapper',    d:'+1 trap whenever traps are found'},
};
const NAMES=['Sam','Mara','Dex','Ines','Jonah','Tess','Rook','Pia','Cole','Wren','Abe','Nico','June','Otis','Lena','Hal'];
const TOWN_POOL=['Pinecrest','Marlow Heights','Ashgrove','Kingsbridge','Redmill','Dunmore','Fenwick','Stillwater','Cold Ridge','Elm Falls','Brackton','Graysville','Millbrook','Copper Hill'];
const SHELTERS={village:['church','barn','garage','motel'],rural:['mill','barn','garage','motel','church'],town:['office','station','store','mill','motel']};

/* ---------- world: towns in layers, each with 1-2 routes in and out ---------- */
// three kinds of place, escalating toward the city. Each kind has several street layouts (see roadsFor in townmap.js)
const KINDS={village:{n:'small village',base:10,pop:[.7,.95],lays:3},rural:{n:'rural town',base:11,pop:[.85,1.1],lays:3},town:{n:'town',base:12,pop:[1,1.3],lays:3},city:{n:'port city',base:14,pop:[1.05,1.15],lays:2}};
function kindFor(l,L){if(l===L-1)return'city';const r=Math.random();
  if(l===0)return'village';if(l===1)return r<.8?'village':'rural';if(l===2)return r<.2?'village':r<.8?'rural':'town';if(l===3)return r<.35?'rural':'town';return'town';}
function tryWorld(fixed){
  const sizes=fixed||[1,2,ri(3,4),ri(3,4),2,1],L=sizes.length,names=shuffle(TOWN_POOL.slice()),styles=[],nodes=[],layers=[];
  const tierOf=[1,2,3,3,4,5],diffOf=[0,1,1.9,2.6,3.2,3.8],YS=[[.5],[.3,.7],[.16,.5,.84],[.12,.38,.62,.88]];
  for(let l=0;l<L;l++){const n=sizes[l],arr=[];
    for(let j=0;j<n;j++){const first=l===0,last=l===L-1,kind=kindFor(l,L),K=KINDS[kind];let inside=first?'house':last?'terminal':null;
      if(!inside){const pool=SHELTERS[kind].filter(s=>!styles.includes(s));inside=pick(pool.length?pool:SHELTERS[kind]);styles.push(inside);}
      nodes.push({id:nodes.length,layer:l,kind,lay:ri(0,K.lays-1),name:first?'Hollowbrook':last?'Harbor City':names.pop(),tier:l===3?ri(3,4):tierOf[l],diff:diffOf[l],
        pop:first?1:last?1.1:Math.round(rnd(K.pop[0],K.pop[1])*100)/100,bar:first?80:last?70:ri(45,75),inside,final:last,
        x:clamp(l/(L-1)+(l>0&&l<L-1?(j%2?.025:-.025)+rnd(-.015,.015):0),0,1),y:clamp(YS[n-1][j]+(n>1?rnd(-.045,.045):rnd(-.08,.08)),.1,.9)});
      arr.push(nodes.length-1);}
    layers.push(arr);}
  const edges=[];
  for(let l=0;l<L-1;l++){const A=layers[l],B=layers[l+1];let es=null;
    for(let tries=0;tries<400&&!es;tries++){let i=0,j=0;const e=[[0,0]];
      while(i<A.length-1||j<B.length-1){let st;if(i===A.length-1)st='j';else if(j===B.length-1)st='i';else{const r=Math.random();st=r<.34?'i':r<.68?'j':'d';}
        if(st==='i')i++;else if(st==='j')j++;else{i++;j++;}e.push([i,j]);}
      const od=A.map(()=>0),id=B.map(()=>0);e.forEach(([a,b])=>{od[a]++;id[b]++;});
      if(od.every(d=>d>=1&&d<=2)&&id.every(d=>d>=1&&d<=2))es=e;}
    if(!es)return null;
    for(const [a,b] of es){const na=nodes[A[a]],nb=nodes[B[b]];edges.push({a:na.id,b:nb.id,days:clamp(Math.round(1+Math.random()*1.7+Math.abs(na.y-nb.y)*2.4),1,4)});}}
  for(const n of nodes){const out=edges.filter(e=>e.a===n.id);if(out.length===2&&out[0].days===out[1].days)out[Math.random()<.5?0:1].days+=out[0].days>=3?-1:1;}
  return{nodes,edges};
}
function makeWorld(){for(let k=0;k<60;k++){const w=tryWorld();if(w)return w;}return tryWorld([1,2,2,2,2,1]);}
function townBlurb(n){return KINDS[n.kind].n;}

/* ---------- town + loot generation ---------- */
function pickWeapon(tier,owned){
  const pool=Object.keys(WEAPONS).filter(id=>!owned.includes(id)&&WEAPONS[id].tier>=Math.max(1,tier-1)&&WEAPONS[id].tier<=tier);
  if(!pool.length)return null;
  const w=pool.map(id=>WEAPONS[id].tier===tier?2:1);let t=w.reduce((a,b)=>a+b,0),r=Math.random()*t;
  for(let i=0;i<pool.length;i++){r-=w[i];if(r<=0)return pool[i];}return pool[0];
}
function rollTrap(t){const k=t==='gas'?pick(['gas','gas','bear']):t==='army'?pick(['mine','mine','bear']):pick(['bear','mine','gas','bear']);return{k,n:TRAPS[k].n0};}
function rollLoot(t,tier){const d=BT[t],L={food:0,mats:0,ammo:0,surv:false,wp:false,trap:null};
  const amt=(s,k)=>s&&Math.random()<s[0]?Math.max(1,Math.round(ri(s[1],s[2])*k)):0;
  L.food=amt(d.food,1+.08*(tier-1));L.mats=amt(d.mats,1+.08*(tier-1));L.ammo=amt(d.ammo,1+.08*(tier-1));
  L.surv=Math.random()<(d.surv||0);L.wp=Math.random()<(d.wp||0);L.trap=Math.random()<(d.trap||0)?rollTrap(t):null;return L;}
const POOLS={
  village:['house','house','house','house','house','farm','farm','corner','diner','gas','hardware','gun','clinic'],
  rural:['house','house','house','farm','farm','corner','diner','gas','hardware','gun','clinic','apt'],
  town:['house','house','house','apt','apt','corner','diner','gas','hardware','gun','clinic','mart','police'],
  city:['house','house','apt','apt','apt','corner','diner','gas','hardware','gun','clinic','mart','police','police','army','army'],
};
function makeTown(node){
  const kind=node.kind||'town',tier=node.tier,comp=POOLS[kind].slice();
  if(kind==='town'&&tier>=4)comp.push('army');
  const food={village:['corner','farm'],rural:['corner','diner','farm'],town:['corner','diner','mart'],city:['mart','diner','corner']}[kind];
  const need=['gun','hardware',pick(food)],rest=shuffle(comp.filter(t=>!need.includes(t)));
  const count=clamp(Math.round(KINDS[kind].base*node.pop),6,14),types=need.concat(rest).slice(0,count);
  const bs=types.map((t,i)=>({type:t,cell:i,hours:ri(BT[t].h[0],BT[t].h[1]),searched:false,loot:rollLoot(t,tier)}));
  if(node.layer===0){   // first town: two survivors, a revolver, some gas cylinders
    const hs=bs.filter(b=>b.type==='clinic'||b.type==='apt').concat(shuffle(bs.filter(b=>b.type==='house'||b.type==='farm')));for(let i=0;i<2&&i<hs.length;i++)hs[i].loot.surv=true;
    const g=bs.find(b=>b.type==='gun');if(g){g.loot.wp=true;g.loot.fixed='revolver';}
    const gs=bs.find(b=>b.type==='gas');if(gs&&!gs.loot.trap)gs.loot.trap={k:'gas',n:4};}
  if(!bs.some(b=>b.loot.wp)){const g=bs.find(b=>b.type==='gun')||bs[0];g.loot.wp=true;}
  return{n:node.name,id:node.id,kind,lay:node.lay||0,tier,stage:node.layer,diff:node.diff,pop:node.pop,final:node.final,barMax:node.bar,bs,nights:0,inside:node.inside,barr:makeBarricade(node.inside)};
}
function totalHours(t){return t.bs.reduce((a,b)=>a+b.hours,0);}

/* ---------- run state ---------- */
function newRun(){
  const world=makeWorld(),start=world.nodes[0],town=makeTown(start);
  return{alive:true,day:1,world,at:start.id,visited:[start.id],town,bar:Math.round(town.barMax*.7),
    food:8,mats:12,ammo:60,crew:[],weapons:['pistol'],seenW:['pistol'],load:{you:[null,null],crew:{}},
    traps:{bear:0,mine:0,gas:0},placed:[],tick:[],repairH:0,hunger:0,phase:'day',newW:[],
    kills:0,nightsWon:0,found:0,lost:0,rescued:0,deserted:0,log:['Day 1. The helicopter is wreckage. Make it to Harbor City before the boats leave.'],ui:null};
}
function addLog(s){G.log.push(s);while(G.log.length>6)G.log.shift();}

/* ---------- resources, time and perks ---------- */
function perkCount(k){return G.crew.filter(c=>c.perks&&c.perks.includes(k)).length;}
function partySize(){return 1+G.crew.length;}
function eatersOn(day){return 1+G.crew.filter(c=>!(c.perks&&c.perks.includes('frugal')&&day%2===0)).length;}
function travelCost(days){let f=0;for(let d=1;d<=days;d++)f+=eatersOn(G.day+d);return f;}
function dayHours(){const h=BASE_HOURS+CREW_HOURS*G.crew.length+perkCount('tireless');return G.hunger>0?Math.floor(h/2):h;}
function tickedHours(){return(G.tick||[]).reduce((a,i)=>a+G.town.bs[i].hours,0);}
function freeHours(){return G.phase==='prep'?0:dayHours()-tickedHours()-(G.repairH||0);}
function repairRate(){return Math.round(REPAIR_HP*(1+.5*perkCount('carpenter')));}
function maxRepairH(){return Math.min(G.mats,Math.ceil(Math.max(0,G.town.barMax-G.bar)/repairRate()));}
function outRoutes(){return G.world.edges.filter(e=>e.a===G.at);}
function routeOk(e){return G.food>=travelCost(e.days)&&G.day+e.days<=DAYS_LIMIT;}
function canTravel(){return outRoutes().some(routeOk);}
function foodDays(){let f=G.food,d=0;while(d<60){const e=eatersOn(G.day+d+1);if(f<e)break;f-=e;d++;}return d;}
function makeSurvivor(){
  const nm=pick(NAMES.filter(n=>!G.crew.some(c=>c.n===n))),keys=shuffle(Object.keys(PERKS)),perks=[keys[0]];if(Math.random()<.5)perks.push(keys[1]);
  return{n:nm,sk:ri(0,3),jk:ri(0,4),pn:ri(0,3),hair:pick(['#2b2118','#5a3a1e','#8a6a2a','#1b1b1b','#7a2a1a']),cap:Math.random()<.3?pick(['#3a4452','#4e3a34','#45473a']):null,lh:Math.random()<.35,perks};
}
function removeCrew(ixs){const keep=[],load={};G.crew.forEach((c,i)=>{if(!ixs.includes(i)){load[keep.length]=G.load.crew[i]||null;keep.push(c);}});G.crew=keep;G.load.crew=load;}

/* ---------- loadout: the player has two slots, each survivor one. Empty = pistol sidearm ---------- */
function wScoreYou(id){const w=WEAPONS[id];const cyc=w.mag/w.rate+w.rel,dps=(w.mag*(w.aoe?250:w.dmg)*w.pel)/cyc*(w.pierce>1?1.3:1);return w.melee?dps*.5:dps;}
function wScoreCrew(id){const w=WEAPONS[id];return w.aoe?260:w.dmg*w.pel*(w.pierce>1?1.3:1);}
function canHold(id,k){return id==='pistol'||k==='you'||WEAPONS[id].give;}
function holderOf(id){if(G.load.you[0]===id)return{k:'you',i:0};if(G.load.you[1]===id)return{k:'you',i:1};for(const k in G.load.crew)if(G.load.crew[k]===id)return{k:'crew',i:+k};return null;}
function slotGet(s){return s.k==='you'?G.load.you[s.i]:G.load.crew[s.i];}
function slotSet(s,id){if(s.k==='you')G.load.you[s.i]=id;else G.load.crew[s.i]=id;}
function assignWeapon(id,target){
  if(id==='pistol'){slotSet(target,null);return true;}
  if(!canHold(id,target.k))return false;
  const from=holderOf(id),prev=slotGet(target);
  if(from&&from.k===target.k&&from.i===target.i)return true;
  if(from)slotSet(from,prev&&canHold(prev,from.k)?prev:null);
  slotSet(target,id);return true;
}
function unassign(id){const h=holderOf(id);if(h)slotSet(h,null);}
function firstFreeSlot(id){const c=[{k:'you',i:0},{k:'you',i:1}];G.crew.forEach((x,i)=>c.push({k:'crew',i}));return c.find(s=>!slotGet(s)&&canHold(id,s.k))||null;}
function validateLoad(){
  const seen=new Set();G.load=G.load||{you:[null,null],crew:{}};
  G.load.you=[0,1].map(i=>{const w=(G.load.you||[])[i];return(w&&w!=='pistol'&&G.weapons.includes(w)&&!seen.has(w))?(seen.add(w),w):null;});
  const crew={};G.crew.forEach((c,i)=>{const w=G.load.crew&&G.load.crew[i];crew[i]=(w&&w!=='pistol'&&G.weapons.includes(w)&&!seen.has(w)&&WEAPONS[w].give)?(seen.add(w),w):null;});
  G.load.crew=crew;
}
function autoLoadout(){
  const have=G.weapons.filter(id=>id!=='pistol'),ammoOk=G.ammo>=40;
  const ys=id=>wScoreYou(id)*(WEAPONS[id].inf?1.1:ammoOk?1:.35);
  const sorted=have.slice().sort((a,b)=>ys(b)-ys(a)),main=sorted[0]||null;
  const second=sorted.filter(id=>id!==main).sort((a,b)=>{const m=main&&WEAPONS[main];const ra=m&&WEAPONS[a].auto!==m.auto?1.35:1,rb=m&&WEAPONS[b].auto!==m.auto?1.35:1;return ys(b)*rb-ys(a)*ra;})[0]||null;
  G.load.you=[main,second];
  const left=have.filter(id=>id!==main&&id!==second&&WEAPONS[id].give&&(ammoOk||WEAPONS[id].inf)).sort((a,b)=>wScoreCrew(b)-wScoreCrew(a));
  G.load.crew={};G.crew.forEach((c,i)=>{G.load.crew[i]=left.shift()||null;});
}
