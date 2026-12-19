/* ---------- roguelike layer: data tables (roads, tags, classes, relics, parts, rounds, recipes, fortifications, threats) ---------- */
const ROADS={
  highway:   {n:'Highway',    s:'HWY',dd:-1,w:3,ev:{ambush:3,wreck:3,toll:2,radio:1,cold:1},d:'Fast, thick with dead'},
  back:      {n:'Back road',  s:'BCK',dd:1, w:3,ev:{stranger:3,family:2,cold:1,wreck:1,fever:1},d:'Slow and quiet'},
  checkpoint:{n:'Checkpoint', s:'CHK',dd:0, w:2,ev:{checkpoint:6,ambush:1},d:'An army roadblock'},
  trade:     {n:'Trade route',s:'TRD',dd:0, w:2,ev:{trader:6,toll:1},d:'A trader meets you'},
  washed:    {n:'Washed-out', s:'WSH',dd:-1,w:1.5,ev:{cold:2,wreck:2,stranger:1},d:'Needs materials to clear'},
};
const TAGS={
  market:    {n:'Market',    l:'M',d:'A trader sets up in town'},
  quarantine:{n:'Quarantine',l:'Q',d:'Twice the dead, extra loot'},
  haven:     {n:'Safe haven',l:'S',d:'A quiet night, recruits for hire'},
  depot:     {n:'Depot',     l:'D',d:'A guarded army cache'},
  hospital:  {n:'Hospital',  l:'+',d:'Heals wounds overnight'},
  bunker:    {n:'Bunker',    l:'B',d:'A locked vault holding a relic'},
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

/* ---------- relics ---------- */
const RELICS={
  hunter:   {n:'Hunter\'s eye',   d:'Headshot damage +25%',                    c:''},
  tags:     {n:'Dog tags',        d:'Survivors level up twice as fast',         c:''},
  rations:  {n:'Iron rations',    d:'Nobody eats every third day',              c:''},
  hound:    {n:'Bloodhound',      d:'Town tags are visible one step further',   c:''},
  smith:    {n:'Gunsmith\'s kit', d:'Guns never jam; overhauls are free',       c:''},
  rosary:   {n:'Rosary',          d:'Once, a falling barricade holds at 20 HP', c:'One use'},
  powder:   {n:'Black powder',    d:'Traps do 50% more damage; mines chain',    c:''},
  lastr:    {n:'Last round',      d:'When a survivor falls, the rest fire a volley', c:''},
  spare:    {n:'Spare parts',     d:'Every repair hour adds 3 more HP',         c:''},
  stim:     {n:'Stimulants',      d:'+2 hours every day',                       c:'+1 Noise every night',curse:1},
  bell:     {n:'Rusty bell',      d:'An extra loot roll in every building',     c:'Nights are 20% bigger',curse:1},
  mule:     {n:'Pack mule',       d:'Group capacity becomes five',              c:'The fifth eats double',curse:1},
  scrap:    {n:'Scrap heart',     d:'Materials found +30%',                     c:'Ammo found -20%',curse:1},
  coin:     {n:'Gambler\'s coin', d:'Event odds are shown; safe choices cost 1 more food',c:'',curse:1},
  lamp:     {n:'Widow\'s lamp',   d:'Flares and floodlights twice as strong',   c:'Zombies hit the barricade 30% harder',curse:1},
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
  foregrip:  {slot:'grip',  n:'Foregrip',  d:'Faster reload'},
  stock:     {slot:'grip',  n:'Folding stock',d:'Straighter shots'},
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
  flood:   {n:'Floodlight',     m:5, h:2,d:'Headshots +15%, straighter aim (needs a generator kit)',needs:'gen'},
  gate:    {n:'Choke gate',     m:6, h:2,d:'Traps are twice as effective'},
};
const MAX_FORTS=3;
const KITS={prefab:{n:'Prefab barricade',d:'Arrive with the barricade at full HP'},gen:{n:'Generator',d:'Powers floodlight and fence; burns 1 material a night'},turret:{n:'Sentry turret',d:'Fires at the nearest zombie, using ammo'},fence:{n:'Electric fence',d:'Shocks zombies at the barricade (needs generator)'}};

/* ---------- elites and bosses ---------- */
const AFFIX={
  armoured:{n:'Armoured',d:'triple health, takes little from body shots'},
  swift:   {n:'Swift',   d:'moves 60% faster'},
  regen:   {n:'Regenerating',d:'heals while unharmed'},
  explosive:{n:'Explosive',d:'detonates on death'},
  alpha:   {n:'Alpha',   d:'nearby zombies move faster'},
  infected:{n:'Infected',d:'its bite wounds survivors'},
};
