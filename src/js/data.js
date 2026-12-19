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
  club:    {n:'Iron pipe',     tier:0,mag:99, dmg:20, rate:1.7,rel:.1,rng:70, pel:1,spr:.03, pierce:1,auto:false,give:true, snd:'bar',     kind:'blade',len:24,melee:true,inf:true},
  machete: {n:'Machete',       tier:1,mag:99, dmg:36, rate:2.2,rel:.1,rng:78, pel:1,spr:.03, pierce:2,auto:false,give:true, snd:'bar',     kind:'blade',len:24,melee:true,inf:true},
  fireaxe: {n:'Fire axe',      tier:1,mag:99, dmg:64, rate:1.2,rel:.1,rng:84, pel:1,spr:.03, pierce:2,auto:false,give:true, snd:'bar',     kind:'axe',  len:32,melee:true,inf:true,stag:1},
  crossbow:{n:'Crossbow',      tier:1,mag:1,  dmg:82, rate:1.2,rel:1.8,rng:700,pel:1,spr:.006,pierce:2,auto:false,give:true, snd:'bow',     kind:'xbow', len:26,res:'bolt',rc:.5,sil:1},
  flaregun:{n:'Flare gun',     tier:1,mag:1,  dmg:12, rate:.8, rel:1.6,rng:560,pel:1,spr:.02, pierce:1,auto:false,give:true, snd:'pistol',  kind:'pistol',len:16,res:'flare',rc:1,burn:5,flare:1},
  doublebarrel:{n:'Double-barrel',tier:2,mag:2,dmg:12,rate:5,  rel:2.6,rng:320,pel:8,spr:.14, pierce:1,auto:false,give:true, snd:'shotgun', kind:'long',  len:32},
  lever:   {n:'Lever-action',  tier:2,mag:7,  dmg:70, rate:2.2,rel:2.4,rng:700,pel:1,spr:.01, pierce:2,auto:false,give:true, snd:'rifle',   kind:'long',  len:36},
  nailgun: {n:'Nail gun',      tier:2,mag:30, dmg:14, rate:8,  rel:2.0,rng:230,pel:1,spr:.05, pierce:2,auto:true, give:true, snd:'smg',     kind:'smg',   len:20,res:'mats',rc:.25},
  heavypistol:{n:'Heavy pistol',tier:3,mag:7, dmg:120,rate:1.5,rel:2.2,rng:560,pel:1,spr:.014,pierce:1,auto:false,give:true, snd:'revolver',kind:'pistol',len:20},
  supsmg:  {n:'Suppressed SMG',tier:3,mag:30, dmg:8,  rate:11, rel:1.8,rng:430,pel:1,spr:.06, pierce:1,auto:true, give:true, snd:'smg',     kind:'smg',   len:24,sil:1},
  dmr:     {n:'Marksman rifle',tier:3,mag:10, dmg:78, rate:2.8,rel:2.6,rng:800,pel:1,spr:.006,pierce:2,auto:false,give:true, snd:'rifle',   kind:'rifle', len:38,hsm:3.2},
  molotov: {n:'Molotov',       tier:3,mag:1,  dmg:0,  rate:1,  rel:.9, rng:420,pel:1,spr:0,   pierce:1,auto:false,give:true, snd:'splinter',kind:'throw', len:10,res:'molotov',rc:1,aoe:{r:62,d:22,burn:6,patch:6}},
  pipebomb:{n:'Pipe bomb',     tier:3,mag:1,  dmg:0,  rate:1,  rel:1.2,rng:420,pel:1,spr:0,   pierce:1,auto:false,give:true, snd:'boom',    kind:'throw', len:10,res:'pipe',rc:1,aoe:{r:100,d:300}},
  lmg:     {n:'Light machine gun',tier:4,mag:100,dmg:16,rate:11, rel:6.0,rng:650,pel:1,spr:.07, pierce:1,auto:true, give:true, snd:'rifle',   kind:'rifle', len:40},
  grenadel:{n:'Grenade launcher',tier:4,mag:6,dmg:0, rate:1.1,rel:3.8,rng:700,pel:1,spr:0,   pierce:1,auto:false,give:true, snd:'boom',    kind:'long',  len:30,res:'grenade',rc:1,aoe:{r:58,d:170}},
  flamer:  {n:'Flamethrower',  tier:4,mag:100,dmg:3,  rate:20, rel:4.0,rng:150,pel:1,spr:.12, pierce:4,auto:true, give:false,snd:'saw',     kind:'flame', len:34,res:'fuel',rc:.08,burn:3,flame:1},
  amr:     {n:'Anti-materiel rifle',tier:5,mag:5,dmg:420,rate:.8,rel:3.4,rng:900,pel:1,spr:.004,pierce:5,auto:false,give:true, snd:'rifle',   kind:'long',  len:46,ac:3},
  autoshot:{n:'Auto-shotgun',  tier:5,mag:20, dmg:11, rate:4.5,rel:3.2,rng:300,pel:6,spr:.16, pierce:1,auto:true, give:true, snd:'shotgun', kind:'long',  len:34,ac:2},
  rpg:     {n:'RPG',           tier:5,mag:1,  dmg:0,  rate:.8, rel:4.2,rng:900,pel:1,spr:0,   pierce:1,auto:false,give:true, snd:'boom',    kind:'rpg',   len:44,aoe:{r:95,d:420},ac:4},
};
const ZT={
  normal: {hp:44, sp:24, atk:1.1,dmg:1,sz:1,   lean:.2},
  runner: {hp:34, sp:70, atk:.9, dmg:1,sz:.98, lean:.42},
  dog:    {hp:20, sp:118,atk:.7, dmg:1,sz:.95, lean:0},
  fat:    {hp:180,sp:16, atk:1.5,dmg:2,sz:1.08,lean:.1},
  armored:{hp:100,sp:21, atk:1.1,dmg:1,sz:1.03,lean:.16,armor:.22},
  crawler:{hp:28, sp:50, atk:1,  dmg:1,sz:.78, lean:0},
  spitter:{hp:36, sp:20, atk:2.2,dmg:2,sz:.98, lean:.1, stand:120},
  screamer:{hp:24,sp:26, atk:7,  dmg:0,sz:.92, lean:.08,stand:170},
  bloater:{hp:150,sp:14, atk:1.8,dmg:2,sz:1.12,lean:.05},
  riot:   {hp:90, sp:22, atk:1.1,dmg:1,sz:1.03, lean:.12},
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
  bunker:  {n:'Bunker',         h:[2,2],hint:'relic',locked:1},
  clinic:  {n:'Clinic',         h:[4,5],hint:'surv',food:[.35,1,2], mats:[.2,1,2],               surv:.45},
};
const TRAPS={bear:{n:'Bear Trap',n0:3},mine:{n:'Land Mine',n0:2},gas:{n:'Gas Cylinder',n0:4},wire:{n:'Spiked wire',n0:0}};
// every survivor rolls 1-2 of these
const PERKS={
  carpenter:{n:'Carpenter',  d:'repairs go 50% further'},
  scavenger:{n:'Scavenger',  d:'+25% from every search'},
  forager:  {n:'Good nose',  d:'+2 food whenever food is found'},
  tireless: {n:'Tireless',   d:'+1 hour every day'},
  frugal:   {n:'Light eater',d:'only eats every other day'},
  quick:    {n:'Quick hands',d:'reloads in half the time'},
  thrifty:  {n:'Thrifty',    d:'wastes less ammo'},
  tough:    {n:'Tough',      d:'shrugs off one deadly blow a night'},
  sickly:   {n:'Sickly',     d:'wounds last twice as long',bad:1},
  glutton:  {n:'Glutton',    d:'eats double',bad:1},
  nervous:  {n:'Nervous',    d:'aims worse in a swarm',bad:1},
  loud:     {n:'Loud',       d:'adds Noise every night',bad:1},
  superstitious:{n:'Superstitious',d:'morale drops hard when anyone dies',bad:1},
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
  decorateWorld(nodes,edges);
  return{nodes,edges};
}
function decorateWorld(nodes,edges){
  for(const e of edges){const la=nodes[e.a].layer,ks=Object.keys(ROADS).filter(k=>k!=='checkpoint'||la>=1),ws=ks.map(k=>ROADS[k].w);let r=Math.random()*ws.reduce((a,b)=>a+b),pk=ks[0];
    for(let i=0;i<ks.length;i++){r-=ws[i];if(r<=0){pk=ks[i];break;}}
    e.type=pk;e.days=clamp(e.days+ROADS[pk].dd,1,5);if(pk==='washed')e.clear=ri(4,8);}
  let havens=0;
  for(const n of nodes){n.tags=[];n.boss=null;if(n.layer===0||n.final)continue;
    const cand=['market','bunker','hospital'];if(n.layer>=2)cand.push('quarantine','depot');if(n.layer<=4&&havens<2)cand.push('haven');
    const r=Math.random(),cnt=r<.35?0:r<.85?1:2;
    for(let k=0;k<cnt;k++){const ok=cand.filter(t=>!n.tags.includes(t)&&!(t==='haven'&&n.tags.includes('quarantine'))&&!(t==='quarantine'&&n.tags.includes('haven')));if(!ok.length)break;const t=pick(ok);n.tags.push(t);if(t==='haven')havens++;}}
  const lair=(n,b)=>{n.boss=b;n.tags=n.tags.filter(t=>t!=='haven');n.tags.push('lair');};
  const l2=nodes.filter(n=>n.layer===2),l3=nodes.filter(n=>n.layer===3);
  if(l2.length)lair(pick(l2),'butcher');if(l3.length)lair(pick(l3),'choir');
  const fin=nodes.find(n=>n.final);fin.boss='harbor';fin.tags=['lair'];
  for(const n of nodes){n.dang=clamp(BASE_DANG[n.layer]+(n.tags.includes('quarantine')?1:0)+(n.boss&&!n.final?1:0),1,3);if(n.tags.includes('haven'))n.dang=1;}
}
function makeWorld(){for(let k=0;k<60;k++){const w=tryWorld();if(w)return w;}return tryWorld([1,2,2,2,2,1]);}
function townBlurb(n){return KINDS[n.kind].n;}

/* ---------- town + loot generation ---------- */
function pickWeapon(tier,owned){
  const pool=Object.keys(WEAPONS).filter(id=>!['club','molotov','pipebomb'].includes(id)&&!owned.includes(id)&&WEAPONS[id].tier>=Math.max(1,tier-1)&&WEAPONS[id].tier<=tier);
  if(!pool.length)return null;
  const w=pool.map(id=>WEAPONS[id].tier===tier?2:1);let t=w.reduce((a,b)=>a+b,0),r=Math.random()*t;
  for(let i=0;i<pool.length;i++){r-=w[i];if(r<=0)return pool[i];}return pool[0];
}
function rollTrap(t){const k=t==='gas'?pick(['gas','gas','bear']):t==='army'?pick(['mine','mine','bear']):pick(['bear','mine','gas','bear']);return{k,n:TRAPS[k].n0};}
const KITLOOT={army:.2,police:.08,hardware:.1,gas:.06};
const XLOOT={gun:{part:.35,round:.3,xs:[['bolt',.25,4,8],['flare',.15,1,3],['grenade',.12,1,3]]},police:{part:.25,round:.25,xs:[['flare',.2,1,2],['grenade',.1,1,2]]},
  army:{part:.45,round:.4,xs:[['grenade',.3,2,4],['flare',.2,1,3],['fuel',.25,3,6],['pipe',.15,1,2]]},gas:{xs:[['fuel',.55,3,8]]},hardware:{part:.12,xs:[['molotov',.15,1,2]]},house:{part:.04},apt:{part:.05},farm:{xs:[['bolt',.12,3,6]]}};
function mergeLoot(a,b){a.food+=b.food;a.mats+=b.mats;a.ammo+=b.ammo;a.surv=a.surv||b.surv;a.wp=a.wp||b.wp;a.trap=a.trap||b.trap;a.parts=a.parts.concat(b.parts);a.xs=a.xs.concat(b.xs);a.round=a.round||b.round;a.kit=a.kit||b.kit;return a;}
function rollLoot(t,tier){const d=BT[t],L={food:0,mats:0,ammo:0,surv:false,wp:false,trap:null,parts:[],xs:[],round:null};
  const xd=XLOOT[t]||{};if(Math.random()<(KITLOOT[t]||0))L.kit=pick(['turret','gen','fence','prefab']);if(Math.random()<(xd.part||0))L.parts.push(pick(Object.keys(PARTS)));if(Math.random()<(xd.round||0))L.round={k:pick(['hp','ap','inc','slug']),n:ri(8,20)};
  for(const x of xd.xs||[])if(Math.random()<x[1])L.xs.push({k:x[0],n:ri(x[2],x[3])});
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
  const tags=node.tags||[],retype=(b,t)=>{b.type=t;b.hours=ri(BT[t].h[0],BT[t].h[1]);b.loot=rollLoot(t,tier);},spare=()=>bs.filter(b=>(b.type==='house'||b.type==='farm')&&!b.special).pop()||bs.filter(b=>!b.special&&b.type!=='gun'&&b.type!=='hardware').pop();
  if(tags.includes('quarantine'))for(const b of bs)mergeLoot(b.loot,rollLoot(b.type,tier));
  if(tags.includes('hospital')&&!bs.some(b=>b.type==='clinic')){const h=spare();if(h){retype(h,'clinic');h.special=1;}}
  if(tags.includes('depot')){let a=bs.find(b=>b.type==='army');if(!a){a=spare();if(a)retype(a,'army');}if(a){a.guard=1;a.special=1;a.loot.wp=true;a.loot.parts.push(pick(Object.keys(PARTS)));}}
  if(tags.includes('bunker')){const h=spare();if(h){retype(h,'bunker');h.locked=1;h.special=1;h.loot.relic=true;}}
  if(node.layer===0){   // first town: two survivors, a revolver, some gas cylinders
    const hs=bs.filter(b=>b.type==='clinic'||b.type==='apt').concat(shuffle(bs.filter(b=>b.type==='house'||b.type==='farm')));for(let i=0;i<2&&i<hs.length;i++)hs[i].loot.surv=true;
    const g=bs.find(b=>b.type==='gun');if(g){g.loot.wp=true;g.loot.fixed='revolver';}
    const gs=bs.find(b=>b.type==='gas');if(gs&&!gs.loot.trap)gs.loot.trap={k:'gas',n:4};}
  if(!bs.some(b=>b.loot.wp)){const g=bs.find(b=>b.type==='gun')||bs[0];g.loot.wp=true;}
  return{n:node.name,id:node.id,kind,lay:node.lay||0,tags:(node.tags||[]).slice(),dang:node.dang||1,boss:node.boss||null,tier,stage:node.layer,diff:node.diff,pop:node.pop,final:node.final,barMax:node.bar,bs,nights:0,inside:node.inside,barr:makeBarricade(node.inside)};
}
function totalHours(t){return t.bs.reduce((a,b)=>a+b.hours,0);}

/* ---------- run state ---------- */
function newRun(){
  const world=makeWorld(),start=world.nodes[0],town=makeTown(start);
  return{alive:true,day:1,world,at:start.id,visited:[start.id],town,bar:Math.round(town.barMax*.7),
    food:8,mats:12,ammo:60,crew:[],weapons:['pistol'],seenW:['pistol'],load:{you:[null,null],crew:{}},
    traps:{bear:0,mine:0,gas:0,wire:0},placed:[],tick:[],repairH:0,hunger:0,phase:'day',newW:[],
    noise:0,morale:70,relics:[],parts:[],att:{},cond:{},pfx:{},wround:{},rs:{hp:0,ap:0,inc:0,slug:0},xs:{bolt:0,flare:0,grenade:0,fuel:0,molotov:0,pipe:0},kits:{prefab:0,gen:0,turret:0,fence:0},deploy:null,forts:[],fortPlan:[],evq:[],pendingBoon:0,lostHours:0,arrive:null,lvq:[],
    kills:0,nightsWon:0,found:0,lost:0,rescued:0,deserted:0,log:['Day 1. The helicopter is wreckage. Make it to Harbor City before the boats leave.'],ui:null};
}
function addLog(s){G.log.push(s);while(G.log.length>6)G.log.shift();}

/* ---------- resources, time and perks ---------- */
function perkCount(k){return G.crew.filter(c=>c.perks&&c.perks.includes(k)).length;}
function hasR(id){return G.relics.includes(id);}
function clsCount(k){return G.crew.filter(c=>c.cls===k).length;}
function maxCrew(){return hasR('mule')?5:MAX_CREW;}
const MORALE=['Broken','Shaken','Steady'];
function moraleState(){return G.morale>=60?2:G.morale>=30?1:0;}
function addMorale(n){G.morale=clamp(G.morale+n,0,100);}
function addNoise(n){G.noise=clamp(G.noise+n,0,3);}
function sight(){return 1+(hasR('hound')?1:0)+(clsCount('scout')?1:0);}
function roadDays(e){return e.days+(e.type==='washed'&&G.mats<e.clear?1:0);}
function partySize(){return 1+G.crew.length;}
function eatsToday(c,day){const fr=c.perks&&c.perks.includes('frugal')&&day%2===0;return fr?0:(c.perks&&c.perks.includes('glutton')?2:1);}
function eatersOn(day){if(hasR('rations')&&day%3===0)return 0;let n=1;for(const c of G.crew)n+=eatsToday(c,day);if(hasR('mule')&&G.crew.length>=5)n++;return n;}
function travelCost(days){let f=0;for(let d=1;d<=days;d++)f+=eatersOn(G.day+d);return f;}
function dayHours(){let h=BASE_HOURS+(hasR('stim')?2:0);for(const c of G.crew)h+=(c.wound?CREW_HOURS/2:CREW_HOURS)+(c.perks&&c.perks.includes('tireless')?1:0);h=Math.floor(h)-(G.lostHours||0);if(G.hunger>0)h=Math.floor(h/2);return Math.max(1,h);}
function tickedHours(){return(G.tick||[]).reduce((a,i)=>a+G.town.bs[i].hours,0);}
function planHours(){return(G.repairH||0)+(G.fortPlan||[]).reduce((a,k)=>a+FORTS[k].h,0);}
function freeHours(){return G.phase==='prep'?0:dayHours()-tickedHours()-planHours();}
function repairRate(){return Math.round(REPAIR_HP*(1+.5*(perkCount('carpenter')+clsCount('mechanic'))))+(hasR('spare')?3:0);}
function maxRepairH(){return Math.min(G.mats,Math.ceil(Math.max(0,G.town.barMax-G.bar)/repairRate()));}
function outRoutes(){return G.world.edges.filter(e=>e.a===G.at);}
function routeOk(e){const d=roadDays(e);return G.food>=travelCost(d)&&G.day+d<=DAYS_LIMIT;}
function canTravel(){return outRoutes().some(routeOk);}
function foodDays(){let f=G.food,d=0;while(d<60){const e=eatersOn(G.day+d+1);if(f<e)break;f-=e;d++;}return d;}
function makeSurvivor(cls){
  const nm=pick(NAMES.filter(n=>!G.crew.some(c=>c.n===n))),good=pick(Object.keys(PERKS).filter(k=>!PERKS[k].bad)),perks=[good];
  if(Math.random()<.4)perks.push(pick(Object.keys(PERKS).filter(k=>PERKS[k].bad)));
  return{n:nm,cls:cls||pick(Object.keys(CLASSES)),xp:0,lv:1,ups:[],wound:0,sk:ri(0,3),jk:ri(0,4),pn:ri(0,3),hair:pick(['#2b2118','#5a3a1e','#8a6a2a','#1b1b1b','#7a2a1a']),cap:Math.random()<.3?pick(['#3a4452','#4e3a34','#45473a']):null,lh:Math.random()<.35,perks};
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
function stockShots(id){const w=WEAPONS[id];if(w.inf)return 999;const k=w.res||'ammo',have=k==='ammo'?G.ammo:k==='mats'?G.mats:G.xs[k];return have/Math.max(.05,costOf(id));}
function availOf(id){const w=WEAPONS[id];return w.inf?1.1:clamp(stockShots(id)/(w.res?25:40),.04,1);}
function autoLoadout(){
  const have=G.weapons.filter(id=>id!=='pistol'&&(G.cond[id]===undefined||G.cond[id]>0)),ys=id=>wScoreYou(id)*availOf(id)*(G.cond[id]!==undefined&&G.cond[id]<30?.7:1);
  const sorted=have.slice().sort((a,b)=>ys(b)-ys(a)),main=sorted[0]||null;
  const second=sorted.filter(id=>id!==main).sort((a,b)=>{const m=main&&WEAPONS[main];const ra=m&&WEAPONS[a].auto!==m.auto?1.35:1,rb=m&&WEAPONS[b].auto!==m.auto?1.35:1;return ys(b)*rb-ys(a)*ra;})[0]||null;
  G.load.you=[main,second];
  const left=have.filter(id=>id!==main&&id!==second&&WEAPONS[id].give&&availOf(id)>=.6&&!WEAPONS[id].aoe).sort((a,b)=>wScoreCrew(b)*availOf(b)-wScoreCrew(a)*availOf(a));
  G.load.crew={};G.crew.forEach((c,i)=>{const mel=left.findIndex(id=>WEAPONS[id].melee);G.load.crew[i]=c.cls==='brawler'&&mel>=0?left.splice(mel,1)[0]:left.shift()||null;});
}
