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
G.crew.push({n:'A',perks:['marksman']},{n:'B',perks:['tireless']});ok(dh.dayHours()===13,'two survivors (one tireless) = 13 hours');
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
dh.state='menu';dh.newGame();G=dh.G;G.weapons.push('shotgun','chainsaw','uzi');G.crew.push({n:'C',perks:['quick']});dh.toPrep();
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
