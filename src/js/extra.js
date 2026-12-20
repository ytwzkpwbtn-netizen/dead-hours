/* ---------- roguelike layer: data tables (roads, tags, classes, relics, parts, rounds, recipes, fortifications, threats) ---------- */
const ROADS={
  highway:   {n:'Highway',    s:'HWY',dd:-1,w:3,ev:{ambush:3,wreck:2,toll:2,radio:1,cold:1,convoy:2,horde:2,tanker:1,storm:1,gunlocker:1,trapped:1},d:'Fast, thick with dead'},
  back:      {n:'Back road',  s:'BCK',dd:1, w:3,ev:{stranger:3,family:2,cold:1,wreck:1,fever:1,camp:2,dog:2,orchard:2,deer:2,campfire:2,storm:1,pharmacy:1,tripwire:1,medic:1},d:'Slow and quiet'},
  checkpoint:{n:'Checkpoint', s:'CHK',dd:0, w:2,ev:{checkpoint:6,ambush:1,deserter:2,convoy:1},d:'An army roadblock'},
  trade:     {n:'Trade route',s:'TRD',dd:0, w:2,ev:{trader:6,toll:1,medic:1,deserter:1,campfire:1},d:'A trader meets you'},
  washed:    {n:'Washed-out', s:'WSH',dd:-1,w:1.5,ev:{cold:2,wreck:2,stranger:1,bridge:3,storm:2,tripwire:1,camp:1},d:'Needs materials to clear'},
};
const TAGS={
  market:    {n:'Market',    l:'M',d:'A trader sets up in town'},
  quarantine:{n:'Quarantine',l:'Q',d:'Twice the dead, extra loot'},
  haven:     {n:'Safe haven',l:'S',d:'A quiet night, recruits for hire'},
  depot:     {n:'Depot',     l:'D',d:'A guarded army cache'},
  hospital:  {n:'Hospital',  l:'+',d:'Heals wounds overnight'},
  bunker:    {n:'Bunker',    l:'B',d:'A locked vault holding gear'},
  lair:      {n:'Lair',      l:'!',d:'A boss waits here'},
};
const BASE_DANG=[1,1,2,2,3,3];
const BOSS_OF={butcher:{n:'The Butcher'},choir:{n:'The Choir'},harbor:{n:'The Harbormaster'}};

/* ---------- classes (a passive, plus one signature ability per night) ---------- */
const CLASSES={
  soldier: {n:'Soldier',  p:'+10% damage with any gun',   a:'Suppress',  ad:'pins the nearest zombies for 4 seconds'},
  medic:   {n:'Medic',    p:'Heals wounds overnight',      a:'Patch up',  ad:'revives or heals an ally mid-fight'},
  mechanic:{n:'Mechanic', p:'Repairs go 50% further',      a:'Jury-rig',  ad:'restores 15 barricade HP at once'},
  scout:   {n:'Scout',    p:'Sees town tags further',      a:'Flare',     ad:'headshots +25% for 8 seconds'},
  brawler: {n:'Brawler',  p:'Needs no ammo: fights in melee',a:'Shove',   ad:'knocks back the barricade crowd'},
  marksman:{n:'Marksman', p:'Straighter shots, quick reload',a:'Called shot',ad:'kills the worst threat outright'},
  trapper: {n:'Trapper',  p:'Traps do 50% more damage',    a:'Detonate',  ad:'sets off every mine and gas cylinder'},
  provider:{n:'Provider', p:'+25% from every search',      a:'Hot meal',  ad:'lifts morale at every dawn'},
};
const CLASS_UP=['Hits harder (+10% damage)','Ability can be used twice a night'];

/* ---------- gear: found equipment that upgrades the group for the rest of the run (ids kept from the old relic table) ---------- */
const RELICS={
  hunter:   {n:'Night-vision goggles',s:'NV',d:'Headshot damage +25%'},
  tags:     {n:'Training manual',     s:'TM',d:'Survivors level up twice as fast'},
  rations:  {n:'Pressure cooker',     s:'PC',d:'Meals stretch: nobody eats every third day'},
  hound:    {n:'Binoculars',          s:'BN',d:'Town tags are visible one step further ahead'},
  smith:    {n:'Gun cleaning kit',    s:'GC',d:'Guns wear half as fast; repairs are free'},
  rosary:   {n:'Steel brace',         s:'SB',d:'Once a run, a falling barricade holds at 20 HP'},
  powder:   {n:'Blasting caps',       s:'BC',d:'Traps do 50% more damage; mines set each other off'},
  lastr:    {n:'Kevlar vests',        s:'KV',d:'A lethal hit on a survivor is stopped once each night'},
  spare:    {n:'Toolbox',             s:'TB',d:'Every repair hour adds 3 more barricade HP'},
  stim:     {n:'Hiking boots',        s:'HB',d:'+1 hour of work every day'},
  bell:     {n:'Metal detector',      s:'MD',d:'Half the time a building holds a second stash'},
  mule:     {n:'Camper van',          s:'CV',d:'Room for a fifth survivor'},
  scrap:    {n:'Salvage tools',       s:'ST',d:'Materials found +30%'},
  coin:     {n:'Field radio',         s:'FR',d:'Event odds are shown before you choose'},
  lamp:     {n:'Tactical lights',     s:'TL',d:'Flares last twice as long; light bonuses to headshots double'},
};
const MAX_RELICS=6;

/* ---------- weapon parts, special rounds, recipes ---------- */
const PARTS={
  suppressor:{slot:'muzzle',n:'Suppressor',d:'Silent shots'},
  comp:      {slot:'muzzle',n:'Compensator',d:'Tighter spread'},
  reddot:    {slot:'optic', n:'Red dot',   d:'Straighter shots'},
  scope:     {slot:'optic', n:'Scope',     d:'More range, headshots +15%'},
  extmag:    {slot:'mag',   n:'Extended mag',d:'+50% capacity'},
  drum:      {slot:'mag',   n:'Drum mag',  d:'+100% capacity, slower reload'},
  foregrip:  {slot:'grip',  n:'Foregrip',  d:'Steadier in full-auto'},
  stock:     {slot:'grip',  n:'Folding stock',d:'Less kick, straighter shots'},
};
const SLOTS=['muzzle','optic','mag','grip'];
const ROUNDS={std:{n:'Standard',l:''},hp:{n:'Hollow point',l:'HP'},ap:{n:'Armour piercing',l:'AP'},inc:{n:'Incendiary',l:'INC'},slug:{n:'Slug',l:'SLUG'}};
const XNAME={bolt:'Bolts',flare:'Flares',grenade:'Grenades',fuel:'Fuel',molotov:'Molotovs',pipe:'Pipe bombs'};
const PFX={rusty:{n:'Rusty'},tuned:{n:'Tuned'},heavy:{n:'Heavy'},lucky:{n:'Lucky'}};
const RECIPES=[
  {id:'handload',n:'Handload',cost:{mats:4},out:'10 ammo',run(){G.ammo+=10;}},
  {id:'molotov', n:'Molotov x3',cost:{mats:3,food:1},out:'3 fire bombs',run(){G.xs.molotov+=3;}},
  {id:'pipe',    n:'Pipe bomb',cost:{mats:3,ammo:5},out:'1 large blast',run(){G.xs.pipe+=1;}},
  {id:'wire',    n:'Spiked wire',cost:{mats:4},out:'1 wire trap',run(){G.traps.wire+=1;}},
  {id:'suppr',   n:'Suppressor',cost:{mats:6},out:'fits a pistol or SMG',run(){G.parts.push('suppressor');}},
];

/* ---------- fortifications and kits ---------- */
const FORTS={
  wire:    {n:'Barbed wire',    m:6, h:2,d:'Zombies at the barricade take damage every second'},
  spikes:  {n:'Spike strip',    m:8, h:3,d:'Attackers take a reflect hit; fat ones stagger'},
  reinforce:{n:'Reinforced section',m:10,h:3,d:'Barricade maximum HP +25'},
  second:  {n:'Second line',    m:12,h:4,d:'A fallback wall of 25 HP when the first falls'},
  tower:   {n:'Watchtower',     m:8, h:3,d:'One survivor fires from height: range up, safe from melee'},
  flood:   {n:'Floodlight',     m:5, h:2,d:'Battery lamps: headshots +15%, straighter aim'},
  gate:    {n:'Choke gate',     m:6, h:2,d:'Traps are twice as effective'},
};
const MAX_FORTS=3;
const KITS={prefab:{n:'Prefab barricade',d:'Arrive with the barricade at full HP'}};

/* ---------- elites and bosses ---------- */
const AFFIX={
  armoured:{n:'Armoured',d:'triple health, takes little from body shots'},
  swift:   {n:'Swift',   d:'moves 60% faster'},
  regen:   {n:'Regenerating',d:'heals while unharmed'},
  explosive:{n:'Explosive',d:'detonates on death'},
  alpha:   {n:'Alpha',   d:'nearby zombies move faster'},
  infected:{n:'Infected',d:'its bite wounds survivors'},
};
