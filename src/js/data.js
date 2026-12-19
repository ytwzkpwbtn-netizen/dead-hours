/* ---------- game data ---------- */
const DAYS_LIMIT=30,DAY_HOURS=12,MAX_CREW=4;
/* ---------- night-scene geometry: a 3/4 view into a room. y = depth, floor fills the screen ---------- */
const FT=96,VPY=-230,LANE_T=118,LANE_B=382;
function SY(y){return 1.18*(y-VPY)/(LANE_B-VPY);}
function VPX(){return VW*.42;}
function BXB(){return VW-222;}
function bxAt(y){return VPX()+(BXB()-VPX())*(y-VPY)/(VH-VPY);}   // barricade line recedes toward the vanishing point
function bslope(){return (BXB()-VPX())/(VH-VPY);}
// auto:true = holding fires continuously; otherwise one tap per shot (semi-auto, pump, bolt, break-action)
const WEAPONS={
  pistol:  {n:'Pistol',        tier:0,mag:12, dmg:19, rate:3.6,rel:1.1,rng:560,pel:1,spr:.022,pierce:1,auto:false,give:true, snd:'pistol',  kind:'pistol',len:15},
  revolver:{n:'.357 Revolver', tier:1,mag:6,  dmg:62, rate:1.8,rel:2.4,rng:600,pel:1,spr:.012,pierce:1,auto:false,give:true, snd:'revolver',kind:'pistol',len:19},
  chainsaw:{n:'Chainsaw',      tier:1,mag:70, dmg:10, rate:13, rel:3.2,rng:82, pel:1,spr:.03, pierce:3,auto:true, give:false,snd:'saw',     kind:'saw',   len:26,melee:true,armorPen:false},
  shotgun: {n:'Pump Shotgun',  tier:2,mag:6,  dmg:12, rate:1.15,rel:2.6,rng:330,pel:8,spr:.15, pierce:1,auto:false,give:true, snd:'shotgun', kind:'long',  len:34},
  bow:     {n:'Compound Bow',  tier:2,mag:1,  dmg:85, rate:1.3,rel:.8, rng:700,pel:1,spr:.006,pierce:2,auto:false,give:false,snd:'bow',    kind:'bow',   len:26},
  ump:     {n:'UMP-45',        tier:2,mag:25, dmg:9,  rate:9,  rel:1.8,rng:480,pel:1,spr:.06, pierce:1,auto:true, give:true, snd:'smg',     kind:'smg',   len:22},
  uzi:     {n:'Uzi',           tier:3,mag:32, dmg:11, rate:12, rel:1.7,rng:470,pel:1,spr:.07, pierce:1,auto:true, give:true, snd:'smg',     kind:'smg',   len:20},
  sawnoff: {n:'Sawn-off',      tier:3,mag:2,  dmg:13, rate:2.2,rel:1.9,rng:260,pel:7,spr:.2,  pierce:1,auto:false,give:true, snd:'shotgun', kind:'long',  len:24},
  rifle:   {n:'Hunting Rifle', tier:3,mag:5,  dmg:140,rate:.95,rel:2.8,rng:820,pel:1,spr:.004,pierce:2,auto:false,give:true, snd:'rifle',   kind:'long',  len:40},
  m4:      {n:'M4 Carbine',    tier:4,mag:30, dmg:15, rate:9.5,rel:2.0,rng:640,pel:1,spr:.04, pierce:1,auto:true, give:true, snd:'smg',     kind:'rifle', len:36},
  ak:      {n:'AK-47',         tier:4,mag:30, dmg:20, rate:10, rel:2.4,rng:640,pel:1,spr:.05, pierce:1,auto:true, give:true, snd:'rifle',   kind:'rifle', len:36},
  minigun: {n:'Minigun',       tier:5,mag:160,dmg:14, rate:24, rel:5.5,rng:620,pel:1,spr:.09, pierce:1,auto:true, give:false,snd:'smg',     kind:'mini',  len:40},
  rpg:     {n:'RPG',           tier:5,mag:1,  dmg:0,  rate:.8, rel:4.2,rng:900,pel:1,spr:0,   pierce:1,auto:false,give:true, snd:'boom',    kind:'rpg',   len:44,aoe:{r:95,d:420}},
};
const ZT={
  normal: {hp:44, sp:24, atk:1.1,dmg:1,sz:1,   lean:.2},
  runner: {hp:34, sp:70, atk:.9, dmg:1,sz:.98, lean:.42},
  dog:    {hp:20, sp:118,atk:.7, dmg:1,sz:.95, lean:0},
  fat:    {hp:180,sp:16, atk:1.5,dmg:2,sz:1.08,lean:.1},
  armored:{hp:100,sp:21, atk:1.1,dmg:1,sz:1.03,lean:.16,armor:.22},
};
const BT={
  house: {n:'House',       h:[2,4],col:'#9b7455',hint:'',   loot:{sup:.45,surv:.1, trap:.08,wp:.03}},
  apt:   {n:'Apartments',  h:[4,5],col:'#82716a',hint:'',   loot:{sup:.55,surv:.18,trap:.1, wp:.05}},
  corner:{n:'Corner Store',h:[2,3],col:'#b5873c',hint:'$',  loot:{sup:.8, surv:.04,trap:.05,wp:0}},
  mart:  {n:'Supermarket', h:[5,6],col:'#4f8a6e',hint:'$',  loot:{sup:.92,surv:.1, trap:.08,wp:0}},
  bank:  {n:'Bank',        h:[3,4],col:'#6f7d92',hint:'$',  loot:{sup:.85,surv:.04,trap:0,  wp:.05}},
  gun:   {n:'Gun Shop',    h:[3,4],col:'#7b4a45',hint:'gun',loot:{sup:.08,surv:.08,trap:.4, wp:.62}},
  police:{n:'Police Station',h:[5,5],col:'#46607f',hint:'gun',loot:{sup:.12,surv:.22,trap:.25,wp:.5}},
  army:  {n:'Army Surplus',h:[5,6],col:'#5d6b44',hint:'gun',loot:{sup:.15,surv:.06,trap:.5, wp:.7}},
  gas:   {n:'Gas Station', h:[2,3],col:'#a85a3a',hint:'gas',loot:{sup:.35,surv:.03,trap:.5, wp:.05}},
  clinic:{n:'Clinic',      h:[4,5],col:'#6d9a9a',hint:'',   loot:{sup:.4, surv:.28,trap:.04,wp:0}},
};
const TRAPS={bear:{n:'Bear Trap',n0:3},mine:{n:'Land Mine',n0:2},gas:{n:'Gas Cylinder',n0:4}};
// 5 towns: one start, three choices of two, final city. trav = days (and supplies) to reach it.
const STAGES=[
  [{n:'Hollowbrook',tier:1,pop:1,bar:80,trav:0,inside:'house',d:'Where it started.'}],
  [{n:'Pinecrest',tier:2,pop:.75,bar:60,trav:3,inside:'church',d:'Quiet backwoods town. Fewer buildings, longer road.'},
   {n:'Marlow Heights',tier:2,pop:1.25,bar:55,trav:2,inside:'store',d:'Dense suburb. Lots to search, lots of dead.'}],
  [{n:'Ashgrove',tier:3,pop:.8,bar:50,trav:3,inside:'mill',d:'Sleepy mill town. Quieter nights, thin pickings.'},
   {n:'Kingsbridge',tier:3,pop:1.3,bar:55,trav:2,inside:'office',d:'Busy crossroads. Good loot, big crowds.'}],
  [{n:'Redmill',tier:4,pop:.85,bar:50,trav:3,inside:'garage',d:'Industrial edge. Long road, fewer zombies.'},
   {n:'Dunmore',tier:4,pop:1.25,bar:45,trav:2,inside:'station',d:'Packed county seat. Short road, heavy nights.'}],
  [{n:'Harbor City',tier:5,pop:1.1,bar:70,trav:3,final:true,inside:'terminal',d:'The last boats leave from here.'}],
];
const NAMES=['Sam','Mara','Dex','Ines','Jonah','Tess','Rook','Pia','Cole','Wren','Abe','Nico'];

/* ---------- town + loot generation ---------- */
function pickWeapon(tier,owned){
  const pool=Object.keys(WEAPONS).filter(id=>!owned.includes(id)&&WEAPONS[id].tier>=Math.max(1,tier-1)&&WEAPONS[id].tier<=tier);
  if(!pool.length)return null;
  const w=pool.map(id=>WEAPONS[id].tier===tier?2:1);let t=w.reduce((a,b)=>a+b,0),r=Math.random()*t;
  for(let i=0;i<pool.length;i++){r-=w[i];if(r<=0)return pool[i];}return pool[0];
}
function rollTrap(){const k=pick(['bear','mine','gas','gas','bear']);return{k,n:TRAPS[k].n0};}
function makeTown(stage,opt){
  const tier=opt.tier,comp=['house','house','house','apt','corner','gas','mart','gun','clinic'];
  if(tier>=2)comp.push('bank');if(tier>=3)comp.push('police');if(tier>=4)comp.push('army');if(tier>=3)comp.push('house');
  const need=['gun','corner'];let rest=shuffle(comp.filter(t=>!need.includes(t)));
  const count=clamp(Math.round(comp.length*opt.pop),7,11);
  const types=need.concat(rest).slice(0,count);
  const cells=shuffle([...Array(12).keys()]).slice(0,count);
  const bs=types.map((t,i)=>{const d=BT[t],L=d.loot;
    const b={type:t,cell:cells[i],hours:ri(d.h[0],d.h[1]),searched:false,
      loot:{sup:Math.random()<L.sup?(Math.random()<.65?1:2)+(tier>=3&&Math.random()<.3?1:0):0,surv:Math.random()<L.surv,wp:Math.random()<L.wp,trap:Math.random()<L.trap?rollTrap():null}};
    return b;});
  // guarantees so a town can always be left and always has something worth finding
  const bytype=t=>bs.filter(b=>b.type===t);
  let sup=bs.reduce((a,b)=>a+b.loot.sup,0);
  const need_sup=stage===0?4:5;const sb=bs.filter(b=>BT[b.type].hint==='$'||b.type==='house'||b.type==='apt');
  while(sup<need_sup&&sb.length){pick(sb).loot.sup++;sup++;}
  if(!bs.some(b=>b.loot.wp)){const gb=bytype('gun')[0]||bs[0];gb.loot.wp=true;}
  if(stage===0){ // tutorial town: two survivors, a revolver, a trap pickup
    const hs=bs.filter(b=>b.type==='house'||b.type==='apt'||b.type==='clinic');
    shuffle(hs);for(let i=0;i<2&&i<hs.length;i++)hs[i].loot.surv=true;
    const g=bytype('gun')[0];if(g){g.loot.wp=true;g.loot.fixed='revolver';}
    const gs=bytype('gas')[0];if(gs&&!gs.loot.trap)gs.loot.trap={k:'gas',n:4};
  }
  return {n:opt.n,tier,stage,pop:opt.pop,final:!!opt.final,barMax:opt.bar,bs,nights:0,inside:opt.inside,barr:makeBarricade(opt.inside)};
}
function totalHours(t){return t.bs.reduce((a,b)=>a+b.hours,0);}

/* ---------- run state ---------- */
function newRun(){
  const town=makeTown(0,STAGES[0][0]);
  const g={alive:true,day:1,hours:DAY_HOURS,supplies:1,town,bar:town.barMax,
    crew:[],weapons:['pistol'],load:{you:['pistol',null],crew:{}},
    traps:{bear:0,mine:0,gas:0},placed:[],kills:0,nightsWon:0,found:0,log:['Day 1. The helicopter is wreckage. Make it to Harbor City before the boats leave.'],
    ui:null,route:null,lost:0,rescued:0};
  return g;
}
function addLog(s){G.log.push(s);while(G.log.length>6)G.log.shift();}
function buildingStats(b){const d=BT[b.type];return d;}

/* ---------- loadout helpers ---------- */
function wScoreYou(id){const w=WEAPONS[id];const cyc=w.mag/w.rate+w.rel,dps=(w.mag*(w.aoe?250:w.dmg)*w.pel)/cyc*(w.pierce>1?1.3:1);return w.melee?dps*.5:dps;}
function wScoreCrew(id){const w=WEAPONS[id];return w.aoe?260:w.dmg*w.pel*(w.pierce>1?1.3:1);}
function equipped(){const s=new Set();G.load.you.forEach(w=>w&&s.add(w));for(const k in G.load.crew)if(G.load.crew[k])s.add(G.load.crew[k]);return s;}
function autoLoadout(){
  const have=G.weapons.slice();const you=have.filter(id=>id!=='chainsaw'||have.length<2).sort((a,b)=>wScoreYou(b)-wScoreYou(a));
  const y=[you[0]||'pistol'];
  const second=have.filter(id=>id!==y[0]).sort((a,b)=>{ // prefer a different role than the first (burst vs automatic)
    const ra=WEAPONS[a].auto!==WEAPONS[y[0]].auto?1.35:1,rb=WEAPONS[b].auto!==WEAPONS[y[0]].auto?1.35:1;return wScoreYou(b)*rb-wScoreYou(a)*ra;})[0]||null;
  y.push(second);G.load.you=y;
  const left=have.filter(id=>!y.includes(id)&&WEAPONS[id].give).sort((a,b)=>wScoreCrew(b)-wScoreCrew(a));
  G.load.crew={};G.crew.forEach((c,i)=>{G.load.crew[i]=left.shift()||null;});
}
function validateLoad(){
  const seen=new Set();
  G.load.you=G.load.you.map(w=>{if(w&&G.weapons.includes(w)&&!seen.has(w)){seen.add(w);return w;}return null;});
  if(!G.load.you[0]){G.load.you[0]=G.load.you[1]||'pistol';if(G.load.you[1]===G.load.you[0])G.load.you[1]=null;seen.add(G.load.you[0]);}
  const crew={};G.crew.forEach((c,i)=>{const w=G.load.crew[i];crew[i]=(w&&G.weapons.includes(w)&&!seen.has(w)&&WEAPONS[w].give)?(seen.add(w),w):null;});
  G.load.crew=crew;
}
function cycleSlot(kind,i){
  const used=new Set(),cur=kind==='you'?G.load.you[i]:G.load.crew[i];
  G.load.you.forEach((w,j)=>{if(w&&!(kind==='you'&&j===i))used.add(w);});
  for(const k in G.load.crew)if(G.load.crew[k]&&!(kind==='crew'&&+k===i))used.add(G.load.crew[k]);
  let opts=G.weapons.filter(w=>!used.has(w)&&(kind==='you'||WEAPONS[w].give));
  if(!(kind==='you'&&i===0))opts=[null].concat(opts);
  if(!opts.length)return;
  const ix=opts.indexOf(cur),nx=opts[(ix+1)%opts.length];
  if(kind==='you')G.load.you[i]=nx;else G.load.crew[i]=nx;
  sfx('tap');
}
