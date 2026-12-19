/* ---------- events: road encounters, town visitors, trader, boons ---------- */
function ln(ic,s,bad){return{ic,s,bad:bad?1:0};}
const RES_IC={food:'food',mats:'mats',ammo:'ammo'},RES_N={food:'food',mats:'materials',ammo:'ammo'};
function gain(k,n){n=Math.round(n);if(n<=0)return null;G[k]+=n;return ln(RES_IC[k],'+'+n+' '+RES_N[k]);}
function lose(k,n){n=Math.min(Math.round(n),Math.floor(G[k]));if(n<=0)return null;G[k]-=n;return ln(RES_IC[k],'-'+n+' '+RES_N[k],1);}
function strength(){let s=1;for(const c of G.crew){s+=c.wound?.4:1;if(c.cls==='soldier'||c.cls==='marksman')s+=.4;}
  const ids=[...G.load.you,...Object.values(G.load.crew)].filter(Boolean);s+=Math.max(0,...ids.map(id=>WEAPONS[id].tier))*.25+Math.min(G.ammo,80)/100;return s;}
function skirmish(mod){const th=1.8+G.town.stage*.75+(mod||0),p=clamp(.5+(strength()-th)*.2,.12,.92);return{win:Math.random()<p,p};}
function woundSurv(c){c.wound=c.perks&&c.perks.includes('sickly')?4:2;}
function woundRandom(){const c=pick(G.crew.filter(c=>!c.wound));if(!c)return null;woundSurv(c);addMorale(-3);return ln('surv',c.n+' is wounded.',1);}
function recruitLine(s){if(G.crew.length>=maxCrew())return ln('surv','The camp is full, so they move on.',1);G.crew.push(s);G.rescued++;addMorale(4);return ln('surv',s.n+' joins ('+CLASSES[s.cls].n+')');}
function offerBoon(n){G.pendingBoon=(G.pendingBoon||0)+(n||1);}
function addWeapon(id){G.weapons.push(id);(G.newW=G.newW||[]).push(id);G.cond[id]=100;if(Math.random()<.25&&WEAPONS[id].tier>0)G.pfx[id]=pick(Object.keys(PFX));}
function wLabel(id){return(G.pfx&&G.pfx[id]?PFX[G.pfx[id]].n+' ':'')+WEAPONS[id].n;}
function partLine(p){G.parts.push(p);return ln('wp','Part: '+PARTS[p].n);}
function hasCls(...k){return G.crew.some(c=>k.includes(c.cls));}
const TRADES=[{g:['ammo',8],r:['food',6]},{g:['food',6],r:['ammo',8]},{g:['food',5],r:['mats',6]},{g:['mats',6],r:['food',5]},{g:['mats',5],r:['ammo',7]},{g:['ammo',8],r:['mats',7]}];
const odds=(coin,t)=>coin?t:'';

const EV={
  stranger:{t:'A wounded stranger',x:'A man sits against a wall, clutching a bleeding leg. He raises one hand as you pass.',
    opts(){const o=[];o.push({t:'Help him',s:'Costs 1 food',o:'Usually he joins; sometimes he was bitten',run(){const a=[lose('food',1)],r=Math.random();
      if(r<.6)a.push(recruitLine(makeSurvivor()));else if(r<.85)a.push(ln('ammo','He thanks you with 4 ammo.'),gain('ammo',4));else{G.bar=Math.max(1,G.bar-15);addMorale(-5);a.push(ln('hp','He was bitten and turned in the night: barricade -15',1));}return a;}});
      if(hasCls('medic'))o.push({t:'Treat him (Medic)',s:'Safe',safe:1,run(){return[Math.random()<.9?recruitLine(makeSurvivor()):gain('ammo',6)];}});
      o.push({t:'Take his gear',s:'+ammo and food, morale drops',run(){addMorale(-8);return[gain('ammo',6),gain('food',3)];}});
      o.push({t:'Walk on',s:'Nothing happens',safe:1,run(){return[ln('surv','You leave him there.')];}});return o;}},
  truck:{t:'Overturned supply truck',x:'A delivery truck lies on its side across the road, its back doors sprung open.',
    opts(){return[{t:'Raid it',s:'Big haul, but noisy',o:'About 1 in 3 the dead come',run(){addNoise(1);const a=[];if(Math.random()<.66)a.push(gain('food',ri(5,9)),gain('ammo',ri(10,18)),gain('mats',3));
      else{const r=skirmish(.2);if(r.win)a.push(ln('surv','The dead came, and you held.'),gain('food',4),gain('ammo',8));else a.push(ln('surv','The dead came and you ran.',1),lose('ammo',12),woundRandom());}return a;}},
      {t:'Strip safe parts',s:'Materials only',safe:1,run(){return[gain('mats',ri(4,6)*(hasCls('mechanic')?2:1))];}},{t:'Leave it',s:'Nothing happens',safe:1,run(){return[];}}];}},
  bunkerdoor:{t:'A locked bunker door',x:'A steel door set into a hillside, a faded stencil above it. Someone sealed it in a hurry.',
    opts(){return[{t:'Cut it open',s:'6 materials',o:'55% gear, otherwise a weapon part',dis:()=>G.mats<6&&'Needs 6 materials',run(){const a=[lose('mats',6)];if(Math.random()<.55){offerBoon(1);a.push(ln('relic','Gear is stashed inside.'));}else a.push(partLine(pick(Object.keys(PARTS))));return a;}},
      {t:'Shoot the lock',s:'Free, but +2 Noise',o:'35% gear',run(){addNoise(2);const a=[ln('ammo','The shots echo for miles.',1)];if(Math.random()<.35){offerBoon(1);a.push(ln('relic','Something rare is inside.'));}else a.push(gain('ammo',ri(6,12)));return a;}},
      {t:'Skip',s:'Nothing happens',safe:1,run(){return[];}}];}},
  rivals:{t:'Rival scavengers',x:'Four armed strangers block the road ahead. One of them has a rifle trained on your chest.',
    opts(){const o=[{t:'Fight',s:'Noisy; someone may be hurt',o:()=>skOdds(0),run(){addNoise(2);const r=skirmish(0),a=[];if(r.win)a.push(ln('surv','You drive them off.'),gain('ammo',ri(10,18)),gain('food',ri(3,6)));else a.push(ln('surv','They beat you back.',1),lose('ammo',ri(10,15)),woundRandom());return a;}},
      {t:'Pay tribute',s:'10 ammo',safe:1,dis:()=>G.ammo<10&&'Needs 10 ammo',run(){return[lose('ammo',10)];}}];
      if(hasCls('scout','soldier'))o.push({t:'Bluff them',s:'Safe (Scout or Soldier)',safe:1,run(){return[ln('surv','They decide you are not worth the trouble.')];}});return o;}},
  fever:{t:'Fever in the group',x:'One of your group is shaking and grey in the face. The others are staying well back.',ok:()=>G.crew.length>0,
    opts(){const o=[{t:'Quarantine them',s:'Lose 4 hours of work',safe:1,run(){G.lostHours=Math.max(G.lostHours,Math.min(4,dayHours()-2));return[ln('surv','You wait it out. -4 hours today.',1)];}},
      {t:'Put them down',s:'Lose the survivor, morale drops',run(){const i=ri(0,G.crew.length-1),nm=G.crew[i].n;removeCrew([i]);addMorale(-15);return[ln('surv','You lose '+nm+'.',1)];}},
      {t:'Hide it',s:'Risky',o:'Half the time it passes',run(){if(Math.random()<.5)return[ln('surv','The fever breaks by itself.')];const c=pick(G.crew);woundSurv(c);return[ln('surv',c.n+' collapses and is wounded.',1)];}}];
      if(hasCls('medic'))o.unshift({t:'Treat the fever (Medic)',s:'Safe',safe:1,run(){return[ln('surv','Rest and clean water do the job.')];}});return o;}},
  radio:{t:'A radio broadcast',x:'Static, then a clear voice: coordinates for an army cache, repeated every minute.',
    opts(){return[{t:'Follow the signal',s:'+1 Noise',run(){addNoise(1);const nx=G.world.nodes.filter(n=>n.layer>G.town.stage&&!n.final&&!n.tags.includes('depot'));if(nx.length){const n=pick(nx);n.tags.push('depot');n.dang=Math.min(3,n.dang);return[gain('ammo',8),ln('ammo','A depot is marked near '+n.name+'.')];}return[gain('ammo',10)];}},
      {t:'Ignore it',s:'Nothing happens',safe:1,run(){return[];}},{t:'Jam the signal',s:'+1 material',safe:1,run(){return[gain('mats',1)];}}];}},
  cold:{t:'A cold snap',x:'The temperature drops overnight. Everyone is shivering before dawn.',
    opts(){return[{t:'Burn materials for warmth',s:'4 materials',safe:1,dis:()=>G.mats<4&&'Needs 4 materials',run(){return[lose('mats',4)];}},
      {t:'Huddle and share food',s:'2 food',safe:1,run(){return[lose('food',2)];}},
      {t:'Press on',s:'Risk of an injury',o:'40% someone is hurt',run(){if(Math.random()<.4){const w=woundRandom();return[w||lose('food',1)];}return[ln('surv','You push through. Nothing happens.')];}}];}},
  family:{t:'A hungry family',x:'A mother and her two boys step out of a barn, thin and wary. She asks if you can spare anything.',ok:()=>G.food>=4,
    opts(){return[{t:'Share 6 food',s:'Morale up, one joins',dis:()=>G.food<6&&'Needs 6 food',run(){addMorale(10);return[lose('food',6),recruitLine(makeSurvivor())];}},
      {t:'Refuse',s:'Morale drops',safe:1,run(){addMorale(-5);return[ln('surv','You keep walking.',1)];}},
      {t:'Trade ammo for materials',s:'8 ammo for 8 materials',dis:()=>G.ammo<8&&'Needs 8 ammo',run(){return[lose('ammo',8),gain('mats',8)];}}];}},
  trader:{t:'A trader',x:'A man with a loaded cart waves you over. "Everything has a price," he says.',
    init(){const d=shuffle(TRADES.slice()).slice(0,3);return{deals:d,relic:Math.random()<.35};},
    opts(c){const o=c.deals.map((d,i)=>({t:'Give '+d.g[1]+' '+RES_N[d.g[0]],s:'Get '+d.r[1]+' '+RES_N[d.r[0]],dis:()=>G[d.g[0]]<d.g[1]&&'Not enough '+RES_N[d.g[0]],run(cx){const a=[lose(d.g[0],d.g[1]),gain(d.r[0],d.r[1])];cx.repeat=true;return a;}}));
      if(c.relic&&!c.sold)o.push({t:'Buy gear',s:'22 food',dis:()=>G.food<22&&'Needs 22 food',run(cx){cx.sold=true;offerBoon(1);return[lose('food',22),ln('relic','He opens a case of strange things.')];}});
      o.push({t:'Done trading',s:'Move on',safe:1,run(){return[];}});return o;}},
  ambush:{t:'Ambush on the road',x:'A burnt-out car blocks the highway. Figures rise from the ditches on both sides.',
    opts(){const o=[{t:'Fight',s:'Noisy and dangerous',o:()=>skOdds(.2),run(){addNoise(1);const r=skirmish(.2),a=[];if(r.win)a.push(ln('surv','You break the ambush.'),gain('ammo',ri(8,14)));else a.push(ln('surv','You are mauled, then escape.',1),lose('ammo',ri(8,14)),woundRandom());return a;}},
      {t:'Pay them off',s:'12 ammo',safe:1,dis:()=>G.ammo<12&&'Needs 12 ammo',run(){return[lose('ammo',12)];}}];
      if(hasCls('scout'))o.unshift({t:'Slip past (Scout)',s:'Safe',safe:1,run(){return[ln('surv','Your Scout finds a way around.')];}});return o;}},
  toll:{t:'A toll gang',x:'Men in scrap armour stand across a bridge. "Toll," says the tallest, tapping a pipe on his palm.',
    opts(){return[{t:'Pay in food',s:'6 food',safe:1,dis:()=>G.food<6&&'Needs 6 food',run(){return[lose('food',6)];}},{t:'Pay in ammo',s:'10 ammo',safe:1,dis:()=>G.ammo<10&&'Needs 10 ammo',run(){return[lose('ammo',10)];}},
      {t:'Fight',s:'Noisy',o:()=>skOdds(.1),run(){addNoise(2);const r=skirmish(.1),a=[];if(r.win)a.push(ln('surv','You clear the bridge.'),gain('food',4),gain('ammo',8));else a.push(ln('surv','They drive you back.',1),lose('ammo',10),woundRandom());return a;}}];}},
  checkpoint:{t:'Army checkpoint',x:'Sandbags, a burnt truck, and a stack of crates. The soldiers are long dead, but the guns are not.',
    opts(){const o=[{t:'Assault it',s:'A hard fight, big reward',o:()=>skOdds(.6),run(){addNoise(2);const r=skirmish(.6),a=[];if(r.win){a.push(ln('surv','The checkpoint is yours.'),gain('ammo',ri(20,32)),partLine(pick(Object.keys(PARTS))));if(Math.random()<.3){offerBoon(1);a.push(ln('relic','Gear in the officer\'s pack.'));}}else a.push(ln('surv','The gunfire drives you back.',1),lose('ammo',15),woundRandom(),woundRandom());return a;}},
      {t:'Bribe a way in',s:'8 food for 22 ammo',dis:()=>G.food<8&&'Needs 8 food',run(){return[lose('food',8),gain('ammo',22)];}}];
      if(hasCls('scout'))o.unshift({t:'Sneak in (Scout)',s:'Safe',safe:1,run(){return[gain('ammo',10),partLine(pick(Object.keys(PARTS)))];}});o.push({t:'Go around',s:'Nothing happens',safe:1,run(){return[];}});return o;}},
  wreck:{t:'A wrecked car',x:'A car sits nose-down in a ditch, the doors hanging open. Something rattles in the boot.',
    opts(){return[{t:'Strip it for parts',s:'Materials',safe:1,run(){return[gain('mats',ri(3,5)*(hasCls('mechanic')?2:1))];}},
      {t:'Search the glovebox',s:'Food and ammo, a small risk of noise',run(){const a=[];if(Math.random()<.5)a.push(gain('food',ri(2,4)),gain('ammo',ri(3,6)));else a.push(ln('surv','Nothing but a map.'));if(Math.random()<.2){addNoise(1);a.push(ln('ammo','The alarm goes off. +1 Noise',1));}return a;}},
      {t:'Leave it',s:'Nothing happens',safe:1,run(){return[];}}];}},
  recruit:{t:'Survivors for hire',x:'The safe haven has two people looking for a group to join. They will come for a share of your food.',
    init(){const a=makeSurvivor(),b=makeSurvivor();while(b.n===a.n||b.cls===a.cls){b.n=pick(NAMES);b.cls=pick(Object.keys(CLASSES));}return{c:[a,b]};},
    opts(c){const o=c.c.map((s,i)=>({t:'Hire '+s.n+' ('+CLASSES[s.cls].n+')',s:'6 food. '+s.perks.map(p=>PERKS[p].n).join(', '),dis:()=>(G.food<6&&'Needs 6 food')||(G.crew.length>=maxCrew()&&'The camp is full'),run(){return[lose('food',6),recruitLine(s)];}}));o.push({t:'Pass',s:'Nothing happens',safe:1,run(){return[];}});return o;}},
  knock:{t:'A knock at dawn',x:'Someone is tapping at the barricade, soft and steady. Alive, by the sound of it.',
    opts(){return[{t:'Give them 2 food',s:'Morale up',dis:()=>G.food<2&&'Needs 2 food',run(){const a=[lose('food',2)];addMorale(4);if(Math.random()<.3)a.push(gain('ammo',6));return a;}},{t:'Ignore it',s:'Nothing happens',safe:1,run(){return[];}}];}},
  rats:{t:'Rats in the stores',x:'You wake to a scrabbling in the dark. The food sacks have been chewed open.',ok:()=>G.food>=6,
    opts(){return[{t:'Smoke them out',s:'1 material',safe:1,dis:()=>G.mats<1&&'Needs 1 material',run(){return[lose('mats',1)];}},{t:'Let them be',s:'Lose 3 food',run(){return[lose('food',3)];}}];}},
  stash:{t:'A hidden stash',x:'Behind a loose board you find a tin box: someone\'s emergency rations.',
    opts(){return[{t:'Take it',s:'+5 food',safe:1,run(){return[gain('food',5)];}}];}},
};

/* ---------- more events: road, town arrival and dawn ---------- */
const anyWound=()=>G.crew.some(c=>c.wound);
function healAll(){let n=0;for(const c of G.crew)if(c.wound){c.wound=0;n++;}return n;}
Object.assign(EV,{
  camp:{t:'An abandoned camp',x:'Tents sagging in the rain, a cold fire pit, a few packs left where they were dropped.',
    opts(){return[{t:'Search the tents',s:'Food and materials, some risk',o:()=>'70% quiet',run(){if(Math.random()<.7)return[gain('food',ri(3,5)),gain('mats',ri(2,4))];addNoise(1);return[ln('surv','The sleepers were not asleep.',1),lose('ammo',6),gain('food',2)];}},
      {t:'Take the tents and tarps',s:'Materials, safe',safe:1,run(){return[gain('mats',ri(3,5))];}},{t:'Move on',s:'Nothing happens',safe:1,run(){return[];}}];}},
  bridge:{t:'A collapsed bridge',x:'The only crossing for miles has dropped into the river. A shopping trolley sticks out of the water.',
    opts(){const o=[{t:'Rebuild a crossing',s:'5 materials',safe:1,dis:()=>G.mats<5&&'Needs 5 materials',run(){return[lose('mats',5)];}},
      {t:'Take the long way round',s:'3 food',safe:1,dis:()=>G.food<3&&'Needs 3 food',run(){return[lose('food',3)];}},
      {t:'Wade across with the gear',s:'Quick, risk of a fall',o:()=>'55% it goes fine',run(){if(Math.random()<.55)return[ln('surv','Cold, wet, and across.')];return[ln('surv','Someone slips and the pack goes in.',1),lose('ammo',ri(6,12)),woundRandom()];}}];
      if(hasCls('mechanic'))o.unshift({t:'Rig a rope bridge (Mechanic)',s:'Safe',safe:1,run(){return[ln('surv','Your Mechanic has a line across in an hour.')];}});return o;}},
  dog:{t:'A stray dog',x:'A thin dog follows you for a mile, keeping its distance, tail low.',
    opts(){return[{t:'Share some food',s:'1 food, morale up',dis:()=>G.food<1&&'Needs 1 food',run(){addMorale(6);const a=[lose('food',1),ln('surv','It stays close all day.')];if(Math.random()<.4)a.push(ln('food','It leads you to a cache.'),gain('food',4),gain('ammo',5));return a;}},{t:'Shoo it away',s:'Nothing happens',safe:1,run(){return[];}}];}},
  tanker:{t:'A fuel tanker',x:'A tanker lies jackknifed across both lanes. The cap is rusted shut, but the valve looks usable.',
    opts(){const o=[{t:'Siphon it',s:'Fuel and scrap, some risk',o:()=>'70% clean',run(){const a=[gain('mats',2)];G.xs.fuel+=ri(5,9);a.push(ln('wp','Fuel for the flamethrower'));if(Math.random()>.7)a.push(ln('hp','A spark: someone is burned.',1),woundRandom());return a;}},
      {t:'Strip the tanker',s:'Materials only',safe:1,run(){return[gain('mats',ri(3,5))];}},{t:'Leave it',s:'Nothing happens',safe:1,run(){return[];}}];
      if(hasCls('mechanic'))o.unshift({t:'Siphon carefully (Mechanic)',s:'Safe',safe:1,run(){G.xs.fuel+=ri(6,10);return[gain('mats',2),ln('wp','Fuel for the flamethrower')];}});return o;}},
  convoy:{t:'A burnt-out military convoy',x:'Six trucks nose to tail, scorched black. The last one still has its tarp tied down.',
    opts(){return[{t:'Strip the trucks',s:'Ammo and parts, noisy',o:()=>skOdds(.3),run(){addNoise(1);const r=skirmish(.3),a=[];if(r.win){a.push(gain('ammo',ri(12,20)));if(Math.random()<.5)a.push(partLine(pick(Object.keys(PARTS))));}else a.push(ln('surv','The dead were in the trucks.',1),lose('ammo',8),woundRandom());return a;}},
      {t:'Search the last truck only',s:'A little ammo, safe',safe:1,run(){return[gain('ammo',ri(5,9))];}},{t:'Leave it',s:'Nothing happens',safe:1,run(){return[];}}];}},
  trapped:{t:'Someone trapped in a car',x:'You hear banging. A face behind a cracked windscreen, a seatbelt stuck, three walkers closing in.',
    opts(){const o=[{t:'Free them',s:'Noisy; they will join',o:()=>skOdds(-.4),run(){addNoise(1);const r=skirmish(-.4),a=[];if(r.win)a.push(ln('surv','The dead go down.'),recruitLine(makeSurvivor()));else a.push(ln('surv','You get them out, and take a bite doing it.',1),woundRandom(),recruitLine(makeSurvivor()));return a;}},
      {t:'Walk past',s:'Morale drops',safe:1,run(){addMorale(-5);return[ln('surv','The banging follows you for a long time.',1)];}}];
      if(hasCls('brawler','soldier'))o.unshift({t:'Cut them out (Soldier or Brawler)',s:'Safe, quiet',safe:1,run(){return[recruitLine(makeSurvivor())];}});return o;}},
  horde:{t:'A horde on the road',x:'A slow river of the dead fills the road from verge to verge, drifting toward you.',
    opts(){const o=[{t:'Wait it out',s:'3 food',safe:1,dis:()=>G.food<3&&'Needs 3 food',run(){return[lose('food',3)];}},
      {t:'Draw them off',s:'6 ammo, +2 Noise',safe:1,dis:()=>G.ammo<6&&'Needs 6 ammo',run(){addNoise(2);return[lose('ammo',6)];}},
      {t:'Run for it',s:'Fast, dangerous',o:()=>'50% clean',run(){if(Math.random()<.5)return[ln('surv','You outrun them.')];return[ln('surv','They catch the back of the group.',1),woundRandom(),lose('ammo',6)];}}];
      if(hasCls('scout'))o.unshift({t:'Slip past (Scout)',s:'Safe',safe:1,run(){return[ln('surv','Your Scout finds a gap in the ditch.')];}});return o;}},
  storm:{t:'A thunderstorm',x:'The sky turns the colour of a bruise. Rain hammers the road and the thunder covers everything.',
    opts(){return[{t:'Shelter in a barn',s:'Lose 3 hours today',safe:1,run(){G.lostHours=Math.max(G.lostHours,Math.min(3,dayHours()-2));return[ln('surv','You wait it out. -3 hours today.',1)];}},
      {t:'Cook a hot meal',s:'2 food, morale up',safe:1,dis:()=>G.food<2&&'Needs 2 food',run(){addMorale(7);return[lose('food',2),ln('surv','Soup and dry socks.')];}},
      {t:'Press on',s:'Risk of an injury',o:()=>'65% fine',run(){if(Math.random()<.65){addMorale(-3);return[ln('surv','Miserable, but nothing breaks.')];}return[woundRandom()||ln('surv','Close call.'),lose('food',1)];}}];}},
  medic:{t:'A travelling medic',x:'A woman with a scuffed bag over her shoulder and a red cross taped to her sleeve. She offers to look at the group.',ok:()=>anyWound()||G.morale<75||G.crew.length<maxCrew(),
    opts(){const o=[];if(anyWound())o.push({t:'Treat everyone',s:'3 food, heals all wounds',safe:1,dis:()=>G.food<3&&'Needs 3 food',run(){const n=healAll();addMorale(3);return[lose('food',3),ln('surv',n+' wound'+(n>1?'s':'')+' dressed.')];}});
      if(G.crew.length<maxCrew())o.push({t:'Ask her to join',s:'4 food',dis:()=>G.food<4&&'Needs 4 food',run(){const s=makeSurvivor('medic');return[lose('food',4),recruitLine(s)];}});
      o.push({t:'Buy bandages',s:'4 ammo for 2 materials and morale',dis:()=>G.ammo<4&&'Needs 4 ammo',run(){addMorale(3);return[lose('ammo',4),gain('mats',2)];}},{t:'Thank her and go',s:'Nothing happens',safe:1,run(){return[];}});return o;}},
  deer:{t:'A deer in the road',x:'A deer stands in the middle of the road, ears turning. Meat on the hoof, if you can take it.',
    opts(){const o=[{t:'Shoot it',s:'3 ammo, +1 Noise',dis:()=>G.ammo<3&&'Needs 3 ammo',run(){addNoise(1);return[lose('ammo',3),gain('food',ri(7,10))];}},
      {t:'Set a snare',s:'2 materials, may fail',o:()=>'60% a catch',dis:()=>G.mats<2&&'Needs 2 materials',run(){const a=[lose('mats',2)];if(Math.random()<.6)a.push(gain('food',ri(5,8)));else a.push(ln('surv','It slips the snare.'));return a;}},
      {t:'Let it go',s:'Nothing happens',safe:1,run(){return[];}}];
      if(hasCls('scout','provider'))o.unshift({t:'Snare it (Scout or Provider)',s:'Safe, quiet',safe:1,run(){return[gain('food',ri(6,9))];}});return o;}},
  orchard:{t:'An overgrown orchard',x:'Rows of apple trees gone wild behind a broken fence. The ground is thick with windfalls.',
    opts(){return[{t:'Gather what you can reach',s:'Food, safe',safe:1,run(){return[gain('food',ri(4,6))];}},{t:'Strip every tree',s:'Lose 2 hours, more food',safe:1,run(){G.lostHours=Math.max(G.lostHours,Math.min(2,dayHours()-2));return[ln('surv','Sticky hands, full sacks. -2 hours today.'),gain('food',ri(9,13))];}},{t:'Keep moving',s:'Nothing happens',safe:1,run(){return[];}}];}},
  pharmacy:{t:'A ransacked pharmacy',x:'The shutters are half up. Something shifts in the dark behind the counter.',
    opts(){const o=[{t:'Search the back room',s:'Medicine, some risk',o:()=>'65% quiet',run(){if(Math.random()<.65){const n=healAll();addMorale(5);return[ln('surv','Antibiotics and clean dressings.'+(n?' '+n+' healed.':'')),gain('food',1)];}addNoise(1);return[ln('surv','Two of the dead were in there.',1),lose('ammo',6),woundRandom()];}},{t:'Take the shelf stock',s:'Little, safe',safe:1,run(){addMorale(2);return[gain('food',1),gain('mats',1)];}},{t:'Leave',s:'Nothing happens',safe:1,run(){return[];}}];
      if(hasCls('medic'))o.unshift({t:'Know what to take (Medic)',s:'Safe',safe:1,run(){const n=healAll();addMorale(6);return[ln('surv','Exactly what the group needs.'+(n?' '+n+' healed.':''))];}});return o;}},
  gunlocker:{t:'A gun locker in a wreck',x:'A steel locker bolted to the floor of an upturned police van. The hasp is bent but holding.',
    opts(){return[{t:'Force it',s:'2 materials',dis:()=>G.mats<2&&'Needs 2 materials',run(){const a=[lose('mats',2)];if(Math.random()<.6)a.push(partLine(pick(Object.keys(PARTS))));else a.push(gain('ammo',ri(8,14)));return a;}},{t:'Shoot the hasp',s:'Free, +1 Noise',run(){addNoise(1);return[Math.random()<.5?partLine(pick(Object.keys(PARTS))):gain('ammo',ri(5,9))];}},{t:'Leave it',s:'Nothing happens',safe:1,run(){return[];}}];}},
  deserter:{t:'A deserter',x:'A soldier in a torn uniform sits on a milestone with a rifle across his knees. He says he knows the roads ahead.',
    opts(){const o=[{t:'Buy his map',s:'6 ammo: towns ahead revealed',safe:1,dis:()=>G.ammo<6&&'Needs 6 ammo',run(){revealAhead();return[lose('ammo',6),ln('surv','His map marks every town for three days ahead.')];}},{t:'Send him away',s:'Nothing happens',safe:1,run(){return[];}}];
      if(G.crew.length<maxCrew())o.splice(1,0,{t:'Take him in',s:'4 food, a Soldier',dis:()=>G.food<4&&'Needs 4 food',run(){return[lose('food',4),recruitLine(makeSurvivor('soldier'))];}});return o;}},
  campfire:{t:'Strangers by a fire',x:'Three travellers around a fire in a ruined petrol station. They look up, hands near their weapons, then wave you in.',
    opts(){return[{t:'Join them',s:'Morale up',safe:1,run(){addMorale(8);const a=[ln('surv','Stories, and a decent supper.')];if(Math.random()<.4)a.push(gain('food',3));return a;}},{t:'Rob them while they sleep',s:'Ammo and food, morale drops',o:()=>skOdds(-.3),run(){addMorale(-8);const r=skirmish(-.3),a=[];if(r.win)a.push(gain('ammo',ri(8,14)),gain('food',ri(3,5)));else a.push(ln('surv','They were not asleep.',1),lose('ammo',8),woundRandom());return a;}},{t:'Keep your distance',s:'Nothing happens',safe:1,run(){return[];}}];}},
  tripwire:{t:'A tripwire',x:'A fishing line, ankle high, running to a pair of cans and a grenade pin. Someone is defending this road.',
    opts(){const o=[{t:'Disarm it',s:'Might yield a mine',o:()=>'55% success',run(){if(Math.random()<.55){G.traps.mine++;return[ln('trap','You lift out a working mine.'),];}addNoise(1);return[ln('hp','It goes off close by.',1),woundRandom()];}},{t:'Go around',s:'Nothing happens',safe:1,run(){return[];}}];
      if(hasCls('mechanic','trapper'))o.unshift({t:'Disarm it (Mechanic or Trapper)',s:'Safe, +1 mine',safe:1,run(){G.traps.mine++;return[ln('trap','A clean lift. One mine.')];}});return o;}},
  plea:{t:'A plea for help',x:'A man with a baseball bat waves you down. His brother is trapped in a house full of the dead; he can pay in what is left in the pantry.',
    opts(){return[{t:'Clear the house',s:'Food, ammo, materials; a fight',o:()=>skOdds(0),run(){const r=skirmish(0),a=[];if(r.win){addMorale(4);a.push(ln('surv','Brothers reunited.'),gain('food',ri(4,7)),gain('ammo',ri(6,12)),gain('mats',ri(3,5)));}else a.push(ln('surv','It goes badly.',1),lose('ammo',ri(8,12)),woundRandom());return a;}},{t:'Decline',s:'Morale drops a little',safe:1,run(){addMorale(-2);return[];}}];}},
  gossip:{t:'A traveller with news',x:'An old man leans on a barrow outside the gate. He has walked the whole county and likes to talk.',
    opts(){return[{t:'Buy his news',s:'4 food: towns ahead revealed',safe:1,dis:()=>G.food<4&&'Needs 4 food',run(){revealAhead();return[lose('food',4),ln('surv','He names every town for three days ahead.')];}},{t:'Swap stories',s:'Morale up',safe:1,run(){addMorale(3);return[];}},{t:'Send him on his way',s:'Nothing happens',safe:1,run(){return[];}}];}},
  leak:{t:'A leak in the roof',x:'Rain has found a gap in the roof boards and is running down the inside of the barricade.',ok:()=>G.bar>10,
    opts(){return[{t:'Patch it',s:'2 materials',safe:1,dis:()=>G.mats<2&&'Needs 2 materials',run(){return[lose('mats',2)];}},{t:'Ignore it',s:'Barricade -8',run(){G.bar=Math.max(1,G.bar-8);return[ln('hp','The boards swell and warp. -8 barricade',1)];}}];}},
  nightmare:{t:'Nightmares',x:'Half the group slept badly. Someone cried out in the small hours and nobody mentions it.',ok:()=>G.crew.length>0,
    opts(){return[{t:'Hot breakfast',s:'2 food, morale up',safe:1,dis:()=>G.food<2&&'Needs 2 food',run(){addMorale(7);return[lose('food',2)];}},{t:'Push through',s:'Morale drops',run(){addMorale(-5);return[ln('surv','Short tempers all morning.',1)];}}];}},
  argument:{t:'An argument over rations',x:'Two of your people are shouting by the stores. One of them has a hand on a knife.',ok:()=>G.crew.length>=2,
    opts(){const o=[{t:'Split it fairly',s:'1 food',safe:1,dis:()=>G.food<1&&'Needs 1 food',run(){addMorale(2);return[lose('food',1)];}},{t:'Side with the stronger one',s:'Quick, morale drops',run(){addMorale(-6);return[ln('surv','The other one stops talking to you.',1)];}},{t:'Let them cool off',s:'Lose 2 hours',safe:1,run(){G.lostHours=Math.max(G.lostHours,Math.min(2,dayHours()-2));return[ln('surv','It blows over. -2 hours today.',1)];}}];
      if(hasCls('provider'))o.unshift({t:'Cook something (Provider)',s:'Safe, morale up',safe:1,run(){addMorale(5);return[];}});return o;}},
  birthday:{t:'A birthday',x:'Somebody quietly mentions today is their birthday. The group goes very still.',ok:()=>G.crew.length>0&&G.food>=6,
    opts(){return[{t:'A small party',s:'3 food, morale up',dis:()=>G.food<3&&'Needs 3 food',run(){addMorale(12);return[lose('food',3),ln('surv','A candle in a tin of peaches. Nobody forgets it.')];}},{t:'Keep working',s:'Nothing happens',safe:1,run(){return[];}}];}},
  pack:{t:'A dead scavenger\'s pack',x:'A body slumped against the outer wall, a heavy pack still strapped on. The dead are not far.',
    opts(){return[{t:'Retrieve it',s:'Supplies, a small risk',o:()=>'60% quiet',run(){if(Math.random()<.6)return[gain('ammo',ri(6,12)),gain('food',ri(2,4))];addNoise(1);return[ln('surv','It was bait.',1),woundRandom()];}},{t:'Leave it',s:'Nothing happens',safe:1,run(){return[];}}];}},
  scratch:{t:'Scratching at the wall',x:'Something is dragging itself along the outside of the barricade. Slow, patient, insistent.',
    opts(){return[{t:'Wait quietly',s:'Nothing happens',safe:1,run(){return[];}},{t:'Reinforce while it scrabbles',s:'Lose 2 hours, barricade +10',safe:1,run(){G.lostHours=Math.max(G.lostHours,Math.min(2,dayHours()-2));G.bar=Math.min(G.town.barMax,G.bar+10);return[ln('hp','+10 barricade. -2 hours today.')];}},{t:'Put it down',s:'1 ammo, +1 Noise',dis:()=>G.ammo<1&&'Needs 1 ammo',run(){addNoise(1);return[lose('ammo',1)];}}];}},
});
const DAWN_EV=['knock','rats','stash'];
function skOdds(m){const th=1.8+G.town.stage*.75+m;return Math.round(clamp(.5+(strength()-th)*.2,.12,.92)*100)+'% you win';}
function pickEvent(weights){const ks=Object.keys(weights).filter(k=>EV[k]&&(!EV[k].ok||EV[k].ok()));if(!ks.length)return null;const w=k=>weights[k]/(1+((G.evSeen&&G.evSeen[k])||0)*1.3);let t=ks.reduce((a,k)=>a+w(k),0),r=Math.random()*t;for(const k of ks){r-=w(k);if(r<=0){G.evSeen=G.evSeen||{};G.evSeen[k]=(G.evSeen[k]||0)+1;return k;}}return ks[0];}
function queueRoadEvents(road,days){for(let d=0;d<days;d++)if(Math.random()<.6&&G.evq.length<3){const id=pickEvent(ROADS[road].ev);if(id)G.evq.push(id);}}
function queueTownEvent(){if(Math.random()<.4&&G.evq.length<3){const id=pickEvent({plea:3,gossip:3,stranger:1,family:1});if(id)G.evq.push(id);}}
function queueDawnEvent(){if(G.day>=2&&Math.random()<.42){const id=pickEvent({knock:3,rats:2,stash:2,leak:3,nightmare:2,argument:2,birthday:1,pack:2,scratch:2});if(id)G.evq.push(id);}}
function revealAhead(){const here=G.world.nodes[G.at];G.revealed=G.revealed||[];for(const n of G.world.nodes)if(n.layer>here.layer&&n.layer<=here.layer+3&&!G.revealed.includes(n.id))G.revealed.push(n.id);}

/* ---------- boons ---------- */
function rollRelicOffer(n){const own=G.relics,pool=Object.keys(RELICS).filter(k=>!own.includes(k));return shuffle(pool).slice(0,n);}
function takeRelic(id){if(G.relics.length>=MAX_RELICS){flash('Your pack is full. You cannot carry more gear.');return;}G.relics.push(id);G.ui=null;sfx('find');persist();}

/* ---------- the pump: events, boons, level-ups, arrival, one at a time ---------- */
function pumpEvents(){
  if(G.ui||state!=='day'||!G)return;
  if(G.pendingBoon>0){const o=rollRelicOffer(3);G.pendingBoon--;if(o.length){G.ui={k:'boon',opts:o};sfx('find');return;}}
  if(G.lvq&&G.lvq.length){const n=G.lvq.shift();if(G.crew.some(c=>c.n===n)){G.ui={k:'level',n};sfx('find');return;}}
  while(G.evq.length){const id=G.evq.shift(),E=EV[id];if(!E||(E.ok&&!E.ok()))continue;G.ui={k:'event',id,st:'ask',ctx:E.init?E.init():{},pre:[],lines:[]};sfx('door');return;}
  if(G.arrive){G.ui={k:'arrive',lines:G.arrive.lines};G.arrive=null;}
}
function evOpts(u){return EV[u.id].opts(u.ctx);}
function evChoose(i){
  const u=G.ui;if(!u||u.k!=='event'||u.st!=='ask')return;const o=evOpts(u)[i];if(!o)return;if(o.dis&&o.dis()){sfx('bad');return;}
  const lines=(o.run(u.ctx)||[]).filter(Boolean);
  if(u.ctx.repeat){u.ctx.repeat=false;u.pre=lines;}else{u.st='result';u.lines=lines;}
  for(const l of lines)G.found++;sfx('tap');persist();
}
