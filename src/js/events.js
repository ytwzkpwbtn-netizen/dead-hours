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
    opts(){return[{t:'Cut it open',s:'6 materials',o:'55% a relic, otherwise a weapon part',dis:()=>G.mats<6&&'Needs 6 materials',run(){const a=[lose('mats',6)];if(Math.random()<.55){offerBoon(1);a.push(ln('relic','Something rare is inside.'));}else a.push(partLine(pick(Object.keys(PARTS))));return a;}},
      {t:'Shoot the lock',s:'Free, but +2 Noise',o:'35% a relic',run(){addNoise(2);const a=[ln('ammo','The shots echo for miles.',1)];if(Math.random()<.35){offerBoon(1);a.push(ln('relic','Something rare is inside.'));}else a.push(gain('ammo',ri(6,12)));return a;}},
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
      if(c.relic&&!c.sold)o.push({t:'Buy a relic',s:'28 food',dis:()=>G.food<28&&'Needs 28 food',run(cx){cx.sold=true;offerBoon(1);return[lose('food',28),ln('relic','He opens a case of strange things.')];}});
      o.push({t:'Done trading',s:'Move on',safe:1,run(){return[];}});return o;}},
  ambush:{t:'Ambush on the road',x:'A burnt-out car blocks the highway. Figures rise from the ditches on both sides.',
    opts(){const o=[{t:'Fight',s:'Noisy and dangerous',o:()=>skOdds(.2),run(){addNoise(1);const r=skirmish(.2),a=[];if(r.win)a.push(ln('surv','You break the ambush.'),gain('ammo',ri(8,14)));else a.push(ln('surv','You are mauled, then escape.',1),lose('ammo',ri(8,14)),woundRandom());return a;}},
      {t:'Pay them off',s:'12 ammo',safe:1,dis:()=>G.ammo<12&&'Needs 12 ammo',run(){return[lose('ammo',12)];}}];
      if(hasCls('scout'))o.unshift({t:'Slip past (Scout)',s:'Safe',safe:1,run(){return[ln('surv','Your Scout finds a way around.')];}});return o;}},
  toll:{t:'A toll gang',x:'Men in scrap armour stand across a bridge. "Toll," says the tallest, tapping a pipe on his palm.',
    opts(){return[{t:'Pay in food',s:'6 food',safe:1,dis:()=>G.food<6&&'Needs 6 food',run(){return[lose('food',6)];}},{t:'Pay in ammo',s:'10 ammo',safe:1,dis:()=>G.ammo<10&&'Needs 10 ammo',run(){return[lose('ammo',10)];}},
      {t:'Fight',s:'Noisy',o:()=>skOdds(.1),run(){addNoise(2);const r=skirmish(.1),a=[];if(r.win)a.push(ln('surv','You clear the bridge.'),gain('food',4),gain('ammo',8));else a.push(ln('surv','They drive you back.',1),lose('ammo',10),woundRandom());return a;}}];}},
  checkpoint:{t:'Army checkpoint',x:'Sandbags, a burnt truck, and a stack of crates. The soldiers are long dead, but the guns are not.',
    opts(){const o=[{t:'Assault it',s:'A hard fight, big reward',o:()=>skOdds(.6),run(){addNoise(2);const r=skirmish(.6),a=[];if(r.win){a.push(ln('surv','The checkpoint is yours.'),gain('ammo',ri(20,32)),partLine(pick(Object.keys(PARTS))));if(Math.random()<.3){offerBoon(1);a.push(ln('relic','A relic in the officer\'s pack.'));}}else a.push(ln('surv','The gunfire drives you back.',1),lose('ammo',15),woundRandom(),woundRandom());return a;}},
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
const DAWN_EV=['knock','rats','stash'];
function skOdds(m){const th=1.8+G.town.stage*.75+m;return Math.round(clamp(.5+(strength()-th)*.2,.12,.92)*100)+'% you win';}
function pickEvent(weights){const ks=Object.keys(weights).filter(k=>!EV[k].ok||EV[k].ok());if(!ks.length)return null;let t=ks.reduce((a,k)=>a+weights[k],0),r=Math.random()*t;for(const k of ks){r-=weights[k];if(r<=0)return k;}return ks[0];}
function queueRoadEvents(road,days){for(let d=0;d<days;d++)if(Math.random()<.55&&G.evq.length<2){const id=pickEvent(ROADS[road].ev);if(id)G.evq.push(id);}}
function queueDawnEvent(){if(G.day>2&&Math.random()<.3){const id=pickEvent({knock:3,rats:2,stash:2});if(id)G.evq.push(id);}}

/* ---------- boons ---------- */
function rollRelicOffer(n){const own=G.relics,pool=Object.keys(RELICS).filter(k=>!own.includes(k));return shuffle(pool).slice(0,n);}
function takeRelic(id){if(G.relics.length>=MAX_RELICS){flash('Your pack is full. You cannot carry another relic.');return;}G.relics.push(id);G.ui=null;sfx('find');persist();}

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
  const lines=(o.run(u.ctx)||[]).filter(Boolean);if(hasR('coin')&&o.safe){const l=lose('food',1);if(l)lines.push(l);}
  if(u.ctx.repeat){u.ctx.repeat=false;u.pre=lines;}else{u.st='result';u.lines=lines;}
  for(const l of lines)G.found++;sfx('tap');persist();
}
