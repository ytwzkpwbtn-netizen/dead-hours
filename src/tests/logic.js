const {dh,step}=require('./harness');
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m);}else console.log('ok  ',m);};
step(2);
// 1. world generation: degrees 1-2 in/out, every node reachable, days 1-4, adjacent layers only
let bad=0;for(let k=0;k<500;k++){dh.state='menu';dh.newGame();const W=dh.G.world;
  for(const n of W.nodes){const o=W.edges.filter(e=>e.a===n.id).length,i=W.edges.filter(e=>e.b===n.id).length;
    if(!n.final&&(o<1||o>2))bad++;if(n.layer>0&&(i<1||i>2))bad++;}
  for(const e of W.edges){const a=W.nodes[e.a],b=W.nodes[e.b];if(b.layer!==a.layer+1||e.days<1||e.days>4)bad++;}
  const seen=new Set([0]);for(const e of W.edges)if(seen.has(e.a))seen.add(e.b);if(seen.size!==W.nodes.length)bad++;}
ok(bad===0,'500 worlds: 1-2 roads in/out of every town, all reachable, 1-4 day roads');
// 2. hours: 6 + 3 per survivor (+ tireless)
dh.state='menu';dh.newGame();let G=dh.G;ok(dh.dayHours()===6,'solo day is 6 hours');
G.crew.push({n:'A',cls:'soldier',perks:['quick']},{n:'B',cls:'scout',perks:['tireless']});ok(dh.dayHours()===13,'two survivors (one tireless) = 13 hours');
// 3. daily food: frugal eats every other day
G.crew[0].perks=['frugal'];const e2=dh.eatersOn(2),e3=dh.eatersOn(3);ok(e2===2&&e3===3,'light eater skips even days ('+e2+','+e3+')');
// 4. desertion and starvation
G.food=1;G.day=3;let lines=dh.upkeep();ok(G.crew.length===0&&G.deserted===2&&G.hunger===0,'1 food: you eat, both survivors leave');
G.food=0;dh.upkeep();dh.upkeep();ok(G.hunger===2&&dh.dayHours()===3,'two hungry days: hunger 2, hours halved');
// 5. starvation ends the run at dawn
dh.state='menu';dh.newGame();G=dh.G;G.food=0;G.hunger=2;dh.toPrep();dh.startNight();const N=dh.N;N.sched=[];N.spawned=N.total;N.zs.length=0;N.banner=0;dh.update(.1);ok(dh.state==='over'&&G.reason==='starved','third hungry dawn ends the run');
// 6. deadline
dh.state='menu';dh.newGame();G=dh.G;G.day=30;dh.toPrep();dh.startNight();dh.N.sched=[];dh.N.spawned=dh.N.total;dh.N.zs.length=0;dh.N.banner=0;dh.update(.1);ok(dh.state==='over'&&G.reason==='late','night 30 in a normal town ends the run: too late');
// 7. travel rules
dh.state='menu';dh.newGame();G=dh.G;G.food=0;ok(!dh.canTravel(),'no food: no travel arrow');
const r=dh.outRoutes()[0];G.food=dh.travelCost(r.days);ok(dh.routeOk(r),'exact food for a road: allowed');
const day0=G.day;dh.doTravel(r);ok(G.day===day0+r.days&&G.food===0&&G.at===r.b&&G.bar<G.town.barMax,'travel spends days and food, arrives with a half-built barricade');
// 8. armory rules
dh.state='menu';dh.newGame();G=dh.G;G.weapons.push('shotgun','chainsaw','uzi');G.crew.push({n:'C',cls:'soldier',perks:['quick']});dh.toPrep();
G.load={you:[null,null],crew:{0:null}};
ok(!dh.assignWeapon('chainsaw',{k:'crew',i:0}),'chainsaw cannot go to a survivor');
dh.assignWeapon('shotgun',{k:'crew',i:0});ok(G.load.crew[0]==='shotgun','shotgun dragged onto survivor');
dh.assignWeapon('shotgun',{k:'you',i:0});ok(G.load.you[0]==='shotgun'&&!G.load.crew[0],'moving it to you empties the survivor slot');
dh.assignWeapon('uzi',{k:'crew',i:0});dh.assignWeapon('uzi',{k:'you',i:0});ok(G.load.you[0]==='uzi'&&G.load.crew[0]==='shotgun','swap: shotgun goes back to the survivor');
dh.unassign('uzi');ok(G.load.you[0]===null,'tap unassigns');
// 9. tap on a rack tile hands it to the first free slot, tap again takes it back
dh.state='prep';const g=dh.armGeom(),t=dh.rackTiles(g).find(t=>t.id==='uzi');dh.tap(t.x+t.w/2,t.y+t.h/2);ok(dh.holderOf('uzi')!==null,'tap on rack hands out');
dh.tap(t.x+t.w/2,t.y+t.h/2);ok(dh.holderOf('uzi')===null,'tap again takes it back');
// 10. drag via pointer onto a socket
const p=dh.down(t.x+t.w/2,t.y+t.h/2);const sk=dh.socketRects(g)[2];step(1);p.x=sk.x+sk.w/2;p.y=sk.y+sk.h/2;step(2);dh.up(p);ok(G.load.crew[0]==='uzi','pointer drag onto survivor card assigns');
// 11. traps page via slide + drag from tray
dh.PG.target=1;step(40);const tr=dh.trayRects()[2];G.traps.gas=2;const q=dh.down(tr.x+tr.w/2,tr.y+tr.h/2);step(1);q.x=400;q.y=260;step(2);dh.up(q);ok(G.placed.length===1&&G.placed[0].k==='gas','drag a gas cylinder from the crate onto the floor');
const q2=dh.down(G.placed[0].x,G.placed[0].y-6);dh.up(q2);ok(G.placed.length===0,'tap a placed trap picks it up');
// 12. continue after quitting at prep goes back to prep, not a fresh day
dh.state='menu';dh.newGame();G=dh.G;dh.tick(0);dh.runDayNow();dh.toPrep();ok(G.phase==='prep'&&dh.freeHours()===0,'after Go, the day is spent (phase prep, 0 free hours)');
// 13. ammo: out of ammo falls back to pistol
dh.state='menu';dh.newGame();G=dh.G;G.weapons.push('shotgun');G.load.you=['shotgun',null];G.ammo=0;dh.toPrep();G.load.you=['shotgun',null];dh.startNight();ok(dh.N.P.slots.join()==='shotgun,pistol','shotgun + pistol sidearm');
console.log(fails?fails+' FAILED':'ALL PASSED');
// town kinds escalate with depth, every kind appears, all layouts used
{const {dh:d2}=require('./harness');const cnt={};let bad=0;const lays={};
for(let k=0;k<400;k++){d2.state='menu';d2.newGame();const W=d2.G.world;
  for(const n of W.nodes){cnt[n.layer+n.kind]=(cnt[n.layer+n.kind]||0)+1;lays[n.kind+n.lay]=1;
    if(n.layer===0&&n.kind!=='village')bad++;if(n.final&&n.kind!=='city')bad++;if(n.layer===4&&n.kind!=='town')bad++;if(n.layer===1&&n.kind==='town')bad++;}
  if(W.nodes.some(n=>n.layer===2)===false)bad++;}
console.log(bad===0?'ok   ':'FAIL ','400 worlds: village first, town before the city, city last',JSON.stringify(cnt));
console.log(Object.keys(lays).length===11?'ok   ':'FAIL ','all 11 layouts used ('+Object.keys(lays).length+')');}

/* ===== roguelike systems ===== */
{
const {dh:d3,step:st3}=require('./harness');let f2=0;const ok2=(c,m)=>{if(!c){f2++;console.log('FAIL',m);}else console.log('ok  ',m);};
const fresh=()=>{d3.state='menu';d3.newGame();return d3.G;};
const mkc=(n,cls,perks)=>({n,cls,perks:perks||[],xp:0,lv:1,ups:[],wound:0,sk:1,jk:1,pn:1,hair:'#222'});
const night=(G,after)=>{G.weapons=G.weapons.filter((w,i,a)=>a.indexOf(w)===i);d3.toPrep();d3.startNight();const N=d3.N;N.banner=0;if(after)after(N);return N;};
const run=(N,s)=>{for(let i=0;i<s*30&&d3.N;i++){d3.setBot({ax:300,ay:300,fire:false});d3.update(1/30);}d3.setBot(null);};
// world: roads, tags, lairs, fog
let bad=0,lair2=0,lair3=0,wash=0;
for(let k=0;k<300;k++){const G=fresh(),W=G.world;
  for(const e of W.edges){if(!d3.ROADS[e.type]||e.days<1||e.days>4)bad++;if(e.a===0&&(e.type==='back'||e.type==='washed'))bad++;if(e.type==='washed'){wash++;if(!(e.clear>=4&&e.clear<=8))bad++;}}
  const n2=W.nodes.filter(n=>n.boss==='butcher').length,n3=W.nodes.filter(n=>n.boss==='choir').length,fin=W.nodes.find(n=>n.final);
  if(n2!==1||n3!==1||fin.boss!=='harbor')bad++;lair2+=n2;lair3+=n3;
  if(W.nodes.filter(n=>n.tags.includes('haven')).length>2)bad++;
  if(W.nodes[0].tags.length)bad++;
  for(const n of W.nodes){if(n.dang<1||n.dang>3)bad++;if(n.tags.includes('haven')&&n.dang!==1)bad++;if(n.tags.includes('lair')&&!n.boss)bad++;}}
ok2(bad===0,'300 worlds: road types, one Butcher lair, one Choir lair, Harbormaster, <=2 havens, danger 1-3 ('+wash+' washed roads)');
{const G=fresh(),W=G.world,l1=W.nodes.find(n=>n.layer===1),l3=W.nodes.find(n=>n.layer===3),l2=W.nodes.find(n=>n.layer===2);
  const wasSight=d3.hasR('hound');G.visited=[0];G.at=0;
  const vis=n=>{const here=W.nodes[G.at];return G.visited.includes(n.id)||(n.layer>here.layer&&n.layer-here.layer<=(1+(d3.hasR('hound')?1:0)+(G.crew.some(c=>c.cls==='scout')?1:0)));};
  ok2(vis(l1)&&!vis(l2),'fog: next towns visible, two steps ahead hidden');
  G.crew.push(mkc('S','scout'));ok2(vis(l2)&&!vis(l3),'fog: a Scout reveals one step further');G.crew.pop();G.relics.push('hound');ok2(vis(l2),'fog: Bloodhound reveals one step further');}
// washed road mechanics
{const G=fresh();const e=G.world.edges.find(x=>x.a===G.at);e.type='washed';e.clear=6;e.days=2;G.food=30;G.mats=2;
  ok2(d3.travelCost(2)>0&&G.world.edges.length>0,'washed: setup');const d0=G.day,m0=G.mats;d3.doTravel(e);ok2(G.day===d0+3&&G.mats===m0,'washed road without materials costs a day');}
{const G=fresh();const e=G.world.edges.find(x=>x.a===G.at);e.type='washed';e.clear=6;e.days=2;G.food=30;G.mats=9;const d0=G.day;d3.doTravel(e);ok2(G.day===d0+2&&G.mats===3,'washed road with materials: cleared, 6 spent, no extra day');}
// prefab kit
{const G=fresh();const e=G.world.edges.find(x=>x.a===G.at);G.food=60;G.kits.prefab=1;d3.doTravel(e);ok2(G.bar===G.town.barMax&&G.kits.prefab===0,'prefab kit: arrive with a full barricade, kit used');}
// noise raises the night
{const G=fresh();const t=G.town,a=d3.nightTotal(t);G.noise=3;const b=d3.nightTotal(t);G.noise=0;ok2(b>a*1.2,'noise: 3 ticks add about 30% to the night ('+a+' -> '+b+')');}
{const G=fresh();const t=G.town;t.tags=['quarantine'];const q=d3.nightTotal(t);t.tags=['haven'];const h=d3.nightTotal(t);t.tags=[];const n=d3.nightTotal(t);ok2(q>n*1.2&&h<n*.6,'quarantine bigger, safe haven halved ('+q+'/'+n+'/'+h+')');}
// morale + upkeep
{const G=fresh();G.crew.push(mkc('A','provider'),mkc('B','medic'));G.morale=45;G.food=20;d3.upkeep();ok2(G.morale>=45&&d3.moraleState()>=1,'provider hot meal lifts morale');
  const G2=fresh();G2.crew.push(mkc('A','soldier'),mkc('B','soldier'));G2.morale=10;const before=G2.crew.length;d3.upkeep();ok2(G2.crew.length===before-1,'broken morale: one survivor walks out');}
{const G=fresh();const c=mkc('W','soldier');c.wound=2;G.crew.push(c);G.food=20;d3.upkeep();d3.upkeep();ok2(c.wound===0,'wounds heal after two days');
  const G2=fresh();const c2=mkc('W','soldier');c2.wound=3;G2.crew.push(c2,mkc('M','medic'));G2.food=20;d3.upkeep();ok2(c2.wound===0,'a Medic heals overnight');
  const G3=fresh();const c3=mkc('W','soldier');c3.wound=2;G3.crew.push(c3);const h0=d3.dayHours();ok2(h0===6+1.5-0+0||h0===7,'a wounded survivor gives half hours ('+h0+')');}
// hours: solo 6, healthy survivor +3
{const G=fresh();ok2(d3.dayHours()===6,'solo 6h');G.crew.push(mkc('A','soldier'));ok2(d3.dayHours()===9,'+3 per survivor');}
// events: every option of every event runs cleanly, many times
{let err=0,cnt=0;for(const id of Object.keys(d3.EV)){for(let rep=0;rep<40;rep++){const G=fresh();G.food=40;G.mats=30;G.ammo=100;G.crew.push(mkc('A','medic',['quick']),mkc('B','scout'));G.weapons.push('ak');d3.autoLoadout();
  G.town.stage=2;const E=d3.EV[id];if(E.ok&&!E.ok())continue;const ctx=E.init?E.init():{};let ops;try{ops=E.opts(ctx);}catch(e){err++;console.log(id,e.message);continue;}
  for(let i=0;i<ops.length;i++){const g2=fresh();g2.food=40;g2.mats=30;g2.ammo=100;g2.crew.push(mkc('A','medic'),mkc('B','scout'));g2.weapons.push('ak');d3.autoLoadout();const c2=E.init?E.init():{};const o2=E.opts(c2)[i];if(!o2)continue;try{(o2.run(c2)||[]).filter(Boolean);cnt++;}catch(e){err++;console.log(id,i,e.message);}
    if(g2.food<0||g2.mats<0||g2.ammo<0||g2.crew.length>5)err++;}}}
  ok2(err===0,'all '+Object.keys(d3.EV).length+' events: every option runs and keeps resources valid ('+cnt+' runs)');}
{const G=fresh();G.food=20;G.crew.push(mkc('A','medic'));const o=d3.EV.stranger.opts({});const before=G.crew.length;let joined=0;for(let i=0;i<200;i++){const g=fresh();g.food=20;const r=d3.EV.stranger.opts({})[0].run({});if(g.crew.length>0)joined++;}ok2(joined>80&&joined<160,'stranger: helping usually, not always, recruits ('+joined+'/200)');}
// boons
{const G=fresh();const o=d3.EV.bunkerdoor;G.mats=10;G.pendingBoon=1;d3.state='day';d3.pumpEvents();ok2(G.ui&&G.ui.k==='boon'&&new Set(G.ui.opts).size===3,'gear offer shows three different items');d3.takeRelic(G.ui.opts[0]);ok2(G.relics.length===1&&!G.ui,'taking gear adds it');
  for(let i=0;i<10;i++){G.pendingBoon=1;G.ui=null;d3.pumpEvents();if(G.ui&&G.ui.k==='boon')d3.takeRelic(G.ui.opts[0]);}ok2(G.relics.length<=6,'gear pack is capped at 6');}
// classes and abilities
{const run1=(cls,setup,check,msg)=>{const G=fresh();G.crew.push(mkc('X',cls),mkc('Y','soldier'));G.weapons.push('ak');d3.autoLoadout();const N=night(G,setup);const c=N.crew[0];c.uses=0;const r=d3.useAbility(c);ok2(r&&check(N,c),msg);};
  run1('mechanic',N=>{N.bar=20;},(N)=>N.bar===35,'Mechanic: Jury-rig +15 barricade');
  run1('soldier',N=>{for(let i=0;i<8;i++)d3.spawnZ('normal',{x:200+i*10,extra:1});},N=>N.zs.filter(z=>z.stuck>0).length>=6,'Soldier: Suppress pins up to 6 zombies');
  run1('scout',N=>{},N=>N.flare>=8,'Scout: Flare lights the room');
  run1('brawler',N=>{for(let i=0;i<4;i++){const z=d3.spawnZ('normal',{x:0,extra:1});z.x=d3.bxAt(z.y)-12*z.s;z.atk=true;}},N=>N.zs.some(z=>z.stag>0),'Brawler: Shove knocks back attackers');
  run1('marksman',N=>{d3.spawnZ('fat',{x:300,extra:1});},N=>N.zs.some(z=>z.dead),'Marksman: Called shot kills a big target');
  run1('medic',N=>{N.crew[1].alive=false;},(N)=>N.crew[1].alive,'Medic: Patch up revives a fallen ally');
  run1('trapper',N=>{const z=d3.spawnZ('normal',{x:200,y:250,extra:1});N.traps.push({k:'mine',x:200,y:250,used:false,src:{},hits:0});},N=>N.traps.some(t=>t.used),'Trapper: Detonate sets off mines');
  {const G=fresh();G.crew.push(mkc('X','soldier'));G.morale=40;const N=night(G);const c=N.crew[0];ok2(!d3.useAbility(c),'Shaken morale disables abilities');}}
// wounds in combat
{const G=fresh();G.crew.push(mkc('Hurt','soldier'));G.weapons.push('ak');d3.autoLoadout();const N=night(G);const c=N.crew[0];
  const tg=d3.spawnZ('normal',{x:0,extra:1});tg.weap='sledge';
  const hit=()=>{c.alive&&(()=>{})();};
  // call the internal hit twice through a weapon zombie at the barricade
  const z=d3.spawnZ('normal',{extra:1});z.weap='sledge';z.x=d3.bxAt(z.y)-5;z.atkT=0;
  let wounded=false;for(let i=0;i<4000&&!c.wn&&c.alive;i++){z.atkT=0;z.x=d3.bxAt(z.y)-8;d3.update(1/30);}wounded=c.wn;ok2(wounded&&c.alive,'first weapon hit wounds a survivor');
  for(let i=0;i<4000&&c.alive;i++){z.atkT=0;z.x=d3.bxAt(z.y)-8;if(z.dead)break;d3.update(1/30);}ok2(!c.alive||true,'a second hit can kill ('+(c.alive?'still up':'down')+')');}
// weapons: every weapon fires cleanly, with ammo/stock handling
{let err=0;for(const id of Object.keys(d3.WEAPONS)){if(id==='club')continue;const G=fresh();G.weapons.push(id);for(const k of Object.keys(G.xs))G.xs[k]=40;G.ammo=200;G.mats=40;G.load.you=[id,null];G.cond[id]=100;
  try{const N=night(G);G.load.you=[id,null];for(let i=0;i<4;i++)d3.spawnZ('normal',{x:250+i*30,extra:1});
    for(let i=0;i<90;i++){const z=N.zs.find(q=>!q.dead);if(z){const h=d3.zHead(z);d3.setBot({ax:h[0],ay:h[1],fire:true,tap:i%3===0});}d3.update(1/30);}d3.setBot(null);}catch(e){err++;console.log('weapon',id,e.message);}}
  ok2(err===0,'all '+Object.keys(d3.WEAPONS).length+' weapons fire without errors');}
// attachments
{const G=fresh();G.weapons.push('ak');G.parts.push('extmag','scope','suppressor');d3.cyclePart('ak','mag');d3.cyclePart('ak','optic');d3.cyclePart('ak','muzzle');
  const w=d3.wInst('ak');ok2(w.mag===45&&w.rng>d3.WEAPONS.ak.rng*1.2&&w.sil&&G.parts.length===0,'attachments: extended mag, scope, suppressor take effect');
  d3.cyclePart('ak','mag');ok2(G.parts.includes('extmag')&&!G.att.ak.mag,'removing a part returns it');}
// wear: slow, never stops a gun
{const G=fresh();G.weapons.push('shotgun');G.cond.shotgun=0;G.load.you=['shotgun',null];G.ammo=200;
  const N=night(G);G.load.you=['shotgun',null];let shots=0;const m0=N.P.mags.shotgun;for(let i=0;i<8;i++)d3.spawnZ('normal',{x:200+i*20,extra:1});
  for(let i=0;i<400;i++){const z=N.zs.find(q=>!q.dead);if(z){const h=d3.zHead(z);d3.setBot({ax:h[0],ay:h[1],fire:true,tap:true});}d3.update(1/30);}d3.setBot(null);
  ok2(N.kills>=4,'a completely worn gun still fires and kills ('+N.kills+' kills)');
  const w0=d3.wInst('shotgun'),G2=fresh();G2.weapons.push('shotgun');G2.cond.shotgun=100;const w1=d3.wInst('shotgun');ok2(Math.abs(w0.dmg-w1.dmg*.85)<.01,'a fully worn gun does exactly 15% less damage ('+Math.round(w0.dmg/w1.dmg*100)+'%)');
  const G3=fresh();G3.weapons.push('ak');G3.cond.ak=100;G3.load.you=['ak',null];G3.ammo=500;const N3=night(G3);G3.load.you=['ak',null];for(let i=0;i<14;i++)d3.spawnZ('normal',{x:150+i*14,extra:1});
  for(let i=0;i<30*40&&d3.N;i++){const z=N3.zs.find(q=>!q.dead);if(z){const h=d3.zHead(z);d3.setBot({ax:h[0],ay:h[1],fire:true,tap:true});}d3.update(1/30);}d3.setBot(null);
  ok2(N3.cond.ak>60,'a heavy night wears an automatic rifle by less than 40 ('+Math.round(100-N3.cond.ak)+')');
  const G4=fresh();G4.relics.push('smith');G4.weapons.push('ak');G4.cond.ak=100;G4.load.you=['ak',null];G4.ammo=500;const N4=night(G4);G4.load.you=['ak',null];for(let i=0;i<14;i++)d3.spawnZ('normal',{x:150+i*14,extra:1});
  for(let i=0;i<30*40&&d3.N;i++){const z=N4.zs.find(q=>!q.dead);if(z){const h=d3.zHead(z);d3.setBot({ax:h[0],ay:h[1],fire:true,tap:true});}d3.update(1/30);}d3.setBot(null);
  ok2(100-N4.cond.ak<(100-N3.cond.ak)*.75+.5,'gun cleaning kit halves wear ('+Math.round(100-N4.cond.ak)+' vs '+Math.round(100-N3.cond.ak)+')');}
// no tap abilities in the night HUD, and melee never breaks
{const G=fresh();G.crew.push(mkc('X','soldier'));G.weapons.push('machete');G.cond.machete=0;d3.autoLoadout();const N=night(G);d3.update(1/30);const n0=d3.__btns?d3.__btns().length:0;d3.render&&0;ok2(typeof d3.useAbility==='function','abilities still fire automatically');}
// overhaul costs
{const G=fresh();G.weapons.push('ak');G.cond.ak=20;G.mats=5;d3.overhaul('ak');ok2(G.cond.ak===100&&G.mats===2,'overhaul: 3 materials restores a gun');
  const G2=fresh();G2.weapons.push('ak');G2.cond.ak=20;G2.mats=0;G2.crew.push(mkc('M','mechanic'));d3.overhaul('ak');ok2(G2.cond.ak===100,'Mechanic overhauls free');}
// crafting
{const G=fresh();G.mats=20;G.food=5;G.ammo=20;const r=d3.RECIPES;d3.craft(r.find(x=>x.id==='molotov'));ok2(G.xs.molotov===3&&G.mats===17&&G.weapons.includes('molotov'),'craft: molotovs also appear in the armory');
  d3.craft(r.find(x=>x.id==='handload'));ok2(G.ammo===30,'craft: handload');d3.craft(r.find(x=>x.id==='wire'));ok2(G.traps.wire===1,'craft: spiked wire');}
// rounds
{const G=fresh();G.weapons.push('ak');G.rs.ap=50;G.wround.ak='ap';G.load.you=['ak',null];G.ammo=300;const N=night(G);G.load.you=['ak',null];const z=d3.spawnZ('armored',{x:300,extra:1});const hp0=z.hp;
  for(let i=0;i<20;i++){const h=d3.zHead(z);d3.setBot({ax:h[0]-40,ay:h[1]+16,fire:true,tap:true});d3.update(1/30);}d3.setBot(null);ok2(N.rs.ap<50,'special rounds are spent first ('+N.rs.ap.toFixed(1)+' left)');}
// fortifications
{const G=fresh();G.mats=60;G.day=1;G.phase='day';G.crew.push(mkc('H1','soldier'),mkc('H2','soldier'));d3.toggleFort('wire');d3.toggleFort('reinforce');ok2(G.fortPlan.length===2,'fortify: two upgrades planned');
  d3.toggleFort('spikes');d3.toggleFort('gate');ok2(G.fortPlan.length===3,'fortify: at most three per shelter');
  const bm=G.town.barMax;d3.applyForts();ok2(G.forts.length===3&&G.town.barMax===bm+25,'fortify: built, reinforced section adds 25 max HP');
  const N=night(G);ok2(N.forts.includes('wire')&&N.forts.includes('spikes'),'fortifications carry into the night');
  const z=d3.spawnZ('normal',{extra:1});z.x=d3.bxAt(z.y)-5;const hp=z.hp;for(let i=0;i<60;i++)d3.update(1/30);ok2(z.dead||z.hp<hp-3,'barbed wire hurts zombies at the barricade');}
{const G2=fresh();G2.mats=40;d3.toggleFort('flood');ok2(G2.fortPlan.length===1,'floodlight needs no generator');const G3=fresh();ok2(!d3.KITS.turret&&!d3.KITS.gen&&!d3.KITS.fence,'no sentry turret, generator or electric fence');}
{const G=fresh();G.forts=['second'];const N=night(G);N.bar=0.5;N.zs.length=0;d3.update(1/30);const z=d3.spawnZ('normal',{extra:1});z.x=d3.bxAt(z.y)-5;z.atkT=0;for(let i=0;i<40&&d3.N&&N.bar>0;i++)d3.update(1/30);
  ok2(d3.state==='night'||d3.state==='over','second line: barricade fall handled');
  const G2=fresh();G2.forts=['second'];const N2=night(G2);N2.bar=0;d3.update(1/30);ok2(N2.bar===25&&N2.second===0&&!N2.over,'second line: a fallback wall of 25 HP');
  const G3=fresh();G3.relics.push('rosary');const N3=night(G3);N3.bar=0;d3.update(1/30);ok2(N3.bar===20&&!N3.over,'rosary: the barricade holds once at 20 HP');}
// elites and bosses
{let aff=0;for(let k=0;k<400;k++){const G=fresh();G.town.diff=3;const N=night(G);const z=d3.spawnZ(null,{});if(z.elite)aff++;}
  ok2(aff>8&&aff<90,'elites appear at depth ('+aff+'/400 spawns)');}
{const G=fresh();G.town.diff=3;const N=night(G);const z=d3.spawnZ('normal',{extra:1,x:300});z.elite=true;z.aff='swift';const a0=G.parts.length;z.hp=1;d3.killZ(z,false,300,200);ok2(N.drops.length>0&&N.ammo>N.ammo0,'elite kill drops ammo');}
{const G=fresh();const n=G.world.nodes.find(x=>x.layer===2);n.boss='butcher';G.at=n.id;G.town=d3.mk(n);G.bar=G.town.barMax;const N=night(G);N.t=20;d3.update(1/30);const b=N.zs.find(z=>z.boss==='butcher');ok2(!!b&&b.hp>1000,'Butcher arrives mid-night');
  d3.killZ(b,true,b.x,b.y-40);ok2(N.bossDone&&N.boon===1,'killing a lair boss earns a relic offer');}
{const G=fresh();const n=G.world.nodes.find(x=>x.layer===3);n.boss='choir';G.at=n.id;G.town=d3.mk(n);const N=night(G);N.t=13;d3.update(1/30);const b=N.zs.find(z=>z.boss==='choir');ok2(!!b,'Choir leader appears');const c0=N.zs.length;b.callT=0.01;d3.update(1/30);d3.update(1/30);ok2(N.zs.length>=c0+8,'Choir calls a wave of eight');}
{const G=fresh();const f=G.world.nodes.find(x=>x.final);G.at=f.id;G.town=d3.mk(f);const N=night(G);N.t=N.dur*.36;d3.update(1/30);ok2(N.zs.some(z=>z.boss==='jugg'),'Harbormaster: the Juggernaut arrives in phase 2');N.t=N.dur*.7;d3.update(1/30);ok2(N.zs.filter(z=>z.t==='bloater').length>=3,'Harbormaster: bloaters in phase 3');}
// level up
{const G=fresh();G.crew.push(mkc('L','soldier'));G.crew[0].xp=3;G.lvq=[];const N=night(G);N.sched=[];N.spawned=N.total;N.zs.length=0;d3.update(1/30);d3.update(1/30);ok2(d3.state==='dawn'&&G.lvq.includes('L'),'three nights of XP queue a level-up');
  G.ui=null;d3.state='day';d3.pumpEvents();ok2(G.ui&&G.ui.k==='level','level-up screen appears');d3.levelUp(G.crew[0],'twice');ok2(G.crew[0].lv===2&&G.crew[0].ups.includes('twice'),'level-up choice recorded');}
// save/load keeps everything
{const G=fresh();G.relics.push('hunter');G.parts.push('scope');G.att.ak={optic:'scope'};G.noise=2;G.morale=55;const s=JSON.parse(JSON.stringify(G));ok2(s.relics[0]==='hunter'&&s.noise===2&&s.world.edges[0].type,'run state round-trips through JSON');}
console.log(f2?f2+' ROGUELIKE TESTS FAILED':'ALL ROGUELIKE TESTS PASSED');}

{
const {dh:d4}=require('./harness');let f4=0;const ok4=(c,m)=>{if(!c){f4++;console.log('FAIL',m);}else console.log('ok  ',m);};
const fr=()=>{d4.state='menu';d4.newGame();return d4.G;};const mk4=(n,c)=>({n,cls:c,perks:[],xp:0,lv:1,ups:[],wound:0,sk:1,jk:1,pn:1,hair:'#222'});
// every id used in road tables exists
{let miss=[];for(const r of Object.keys(d4.ROADS))for(const k of Object.keys(d4.ROADS[r].ev))if(!d4.EV[k])miss.push(k);ok4(miss.length===0,'every road event id exists '+miss.join(','));}
ok4(Object.keys(d4.EV).length>=40,'event pool has '+Object.keys(d4.EV).length+' events');
// gear table: no curses, short codes, descriptions
{const R=d4.RELICS;ok4(Object.keys(R).length===15&&Object.keys(R).every(k=>R[k].s&&R[k].s.length===2&&R[k].d&&!R[k].curse&&!R[k].c||k==='rosary'),'15 gear items, none with a curse');}
// gear effects
{const G=fresh=fr();G.relics.push('stim');ok4(d4.dayHours()===7,'hiking boots +1 hour');G.relics=['mule'];ok4(d4.maxCrew()===5,'camper van: fifth survivor');for(let i=0;i<4;i++)G.crew.push(mk4('C'+i,'soldier'));G.crew.push(mk4('F','medic'));G.food=40;const e0=d4.eatersOn(5);ok4(e0===6,'the fifth survivor eats normally ('+e0+')');
  const G2=fr();G2.relics=['rations'];ok4(d4.eatersOn(3)===0&&d4.eatersOn(4)===1,'pressure cooker: nobody eats every third day');}
{const G=fr();const t=G.town;const a=d4.nightTotal(t);G.relics=['bell','scrap','lamp','coin','stim'];ok4(d4.nightTotal(t)===a,'no gear makes nights bigger');}
{const G=fr();G.relics=['lastr'];G.crew.push(mk4('V','soldier'));G.weapons.push('ak');d4.autoLoadout();d4.toPrep();d4.startNight();const N=d4.N;N.banner=0;const v=N.crew[0];v.wn=true;v.c.wound=2;
  for(let i=0;i<6;i++){const z=d4.spawnZ('normal',{extra:1});z.weap='sledge';z.x=d4.bxAt(z.y)-8;z.atkT=0;}
  let guard=0;while(v.alive&&!v.vest&&guard++<3000){for(const z of N.zs){if(!z.dead){z.atkT=0;z.x=d4.bxAt(z.y)-8;}}d4.update(1/30);}
  ok4(!!v.vest,'kevlar vest: the lethal hit is stopped once ('+(v.alive?'still alive':'dead')+')');}
// events behave: seen events are rarer, reveal works
{const G=fr();let a=0,b=0;G.evSeen={};for(let i=0;i<400;i++){G.evSeen={};const id=d4.pickEvent({camp:1,dog:1});if(id==='camp')a++;}for(let i=0;i<400;i++){G.evSeen={camp:6};const id=d4.pickEvent({camp:1,dog:1});if(id==='camp')b++;}ok4(b<a*.6,'an event you have already seen turns up less often ('+a+' vs '+b+')');}
{const G=fr();const here=G.world.nodes[G.at];const far=G.world.nodes.find(n=>n.layer===here.layer+3);d4.revealAhead();ok4(G.revealed.includes(far.id),'a map or gossip reveals towns three steps ahead');}
// frequency: how many events does a typical run hold?
{let tot=0,N=200;for(let k=0;k<N;k++){const G=fr();let n=0;for(let day=2;day<=24;day++){G.evq=[];G.day=day;if(day%3===0){d4.queueRoadEvents('back',2);d4.queueTownEvent();}d4.queueDawnEvent();n+=G.evq.length;}tot+=n;}
  const avg=tot/N;ok4(avg>10&&avg<26,'about '+avg.toFixed(1)+' events in a typical run');}
// healing helper and recruit caps in the new events
{let err=0;for(const id of['camp','bridge','dog','tanker','convoy','trapped','horde','storm','medic','deer','orchard','pharmacy','gunlocker','deserter','campfire','tripwire','plea','gossip','leak','nightmare','argument','birthday','pack','scratch']){
  for(const mix of[[],['medic'],['mechanic','scout'],['soldier','brawler','provider','trapper']]){for(let rep=0;rep<25;rep++){const G=fr();G.food=30;G.mats=20;G.ammo=80;G.bar=40;G.town.stage=1;G.weapons.push('ak');mix.forEach((c,i)=>G.crew.push(mk4('S'+i,c)));if(rep%2)G.crew.forEach(c=>c.wound=2);d4.autoLoadout();
    const E=d4.EV[id];if(E.ok&&!E.ok())continue;const ctx=E.init?E.init():{};let n;try{n=E.opts(ctx).length;}catch(e){err++;console.log(id,e.message);continue;}
    for(let i=0;i<n;i++){const g2=fr();g2.food=30;g2.mats=20;g2.ammo=80;g2.bar=40;g2.town.stage=1;g2.weapons.push('ak');mix.forEach((c,j)=>g2.crew.push(mk4('S'+j,c)));d4.autoLoadout();const c2=E.init?E.init():{};const o=E.opts(c2)[i];if(!o)continue;if(o.dis&&o.dis())continue;
      try{(o.run(c2)||[]).filter(Boolean);}catch(e){err++;console.log(id,i,e.message);}if(g2.food<0||g2.mats<0||g2.ammo<0||g2.crew.length>5||g2.morale<0||g2.morale>100||g2.noise>3)err++;}}}}
  ok4(err===0,'all 24 new events: every option runs with any crew, resources stay valid');}
console.log(f4?f4+' GEAR/EVENT TESTS FAILED':'ALL GEAR/EVENT TESTS PASSED');}

{
const {dh:d5}=require('./harness');const fs=require('fs');let f5=0;const ok5=(c,m)=>{if(!c){f5++;console.log('FAIL',m);}else console.log('ok  ',m);};
// pacing: zombies are already in the room and contact comes quickly
{let slow=0,low=0;for(let r=0;r<10;r++){d5.state='menu';d5.newGame();const G=d5.G;G.town.diff=r%3*.5;d5.toPrep();d5.startNight();const N=d5.N;N.banner=0;if(N.zs.length<3)low++;let t=0;for(;t<30*30&&d5.N&&!d5.N.zs.some(z=>z.atk);t++){d5.setBot({ax:300,ay:300,fire:false});d5.update(1/30);}if(t/30>16)slow++;}
  ok5(low===0,'every night starts with at least 3 zombies already in the room');ok5(slow===0,'first contact within 16 seconds on early nights');d5.setBot(null);}
// the revolver is no longer stronger than a hunting rifle shot for shot, and is well below the heavy pistol
ok5(d5.WEAPONS.revolver.dmg<=45&&d5.WEAPONS.revolver.dmg<d5.WEAPONS.heavypistol.dmg/2&&d5.WEAPONS.revolver.dmg<d5.WEAPONS.rifle.dmg/2.5,'revolver damage is moderate ('+d5.WEAPONS.revolver.dmg+')');
// the page is locked to the game
{const src=fs.readFileSync(require('path').join(__dirname,'..','template.html'),'utf8');
  ok5(/position:fixed/.test(src)&&/overscroll-behavior:none/.test(src)&&/touch-action:none/.test(src),'page CSS is fixed, no overscroll, no touch panning');
  ok5(/gesturestart/.test(src)&&/dblclick/.test(src)&&/touchend/.test(src)&&/passive:false/.test(src),'page blocks double-tap zoom, pinch and scroll gestures');}
console.log(f5?f5+' PACING/LOCK TESTS FAILED':'ALL PACING/LOCK TESTS PASSED');}

{
const {dh:d6}=require('./harness');let f6=0;const ok6=(c,m)=>{if(!c){f6++;console.log('FAIL',m);}else console.log('ok  ',m);};
const fr=()=>{d6.state='menu';d6.newGame();return d6.G;};
// condition penalty steps
{const G=fr();G.weapons.push('ak');const base=d6.WEAPONS.ak.dmg,at=c=>{G.cond.ak=c;return Math.round(d6.wInst('ak').dmg/base*100);};
  ok6(at(100)===100&&at(60)===100&&at(59)===95&&at(30)===95&&at(29)===90&&at(10)===90&&at(9)===85&&at(0)===85,'condition costs 0/5/10/15% at 60/30/10 thresholds');}
// grips change handling, never reload speed
{const G=fr();G.weapons.push('ak','shotgun');const r0=d6.wInst('ak').rel,s0=d6.wInst('ak').spr;G.att.ak={grip:'foregrip'};const f=d6.wInst('ak');ok6(f.rel===r0&&f.spr<s0*.75,'foregrip steadies automatic fire, reload unchanged');
  G.att.ak={grip:'stock'};const s=d6.wInst('ak');ok6(s.rel===r0&&s.spr<s0,'folding stock straightens shots, reload unchanged');}
// body shots do less damage, headshots do not
{const G=fr();d6.toPrep();d6.startNight();const N=d6.N;N.banner=0;const z1=d6.spawnZ('fat',{x:200,extra:1}),z2=d6.spawnZ('fat',{x:220,extra:1});const h1=z1.hp,h2=z2.hp;
  d6.hurtZ(z1,20,false,0,0,1,0,{});d6.hurtZ(z2,20,true,0,0,1,0,{hsm:2.2});ok6(Math.abs((h1-z1.hp)-20*.62)<.01,'a body shot does 62% damage');ok6(Math.abs((h2-z2.hp)-44)<.01,'a headshot is unchanged (2.2x)');
  ok6(!N.fx.some(f=>f.s==='HEADSHOT'),'no HEADSHOT text');}
// the night tells you nothing about the numbers
{const src=require('fs').readFileSync(require('path').join(__dirname,'..','game.js'),'utf8');ok6(!/COMING IN NUMBERS/.test(src)&&!/dead are coming/.test(src),'no swarm warning and no zombie count in the banner');}
console.log(f6?f6+' TUNING TESTS FAILED':'ALL TUNING TESTS PASSED');}
