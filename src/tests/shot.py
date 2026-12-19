# Landscape screenshots of every screen: python3 tests/shot.py [w] [h]   (needs playwright + google-chrome)
import sys,os
from playwright.sync_api import sync_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 844
H=int(sys.argv[2]) if len(sys.argv)>2 else 390
out=os.path.join(os.path.dirname(__file__),'..','..','shots');os.makedirs(out,exist_ok=True)
url='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..','index.html'))
SETUP="""(()=>{const G=__dh.G;G.weapons.push('revolver','shotgun','uzi','rifle','chainsaw','ak','machete','crossbow','lever','dmr','lmg','flamer','molotov');G.newW=['ak','dmr'];
  G.crew.push({n:'Mara',cls:'medic',xp:2,lv:1,ups:[],wound:0,sk:1,jk:1,pn:1,hair:'#5a3a1e',lh:true,perks:['carpenter','nervous']},
              {n:'Dex',cls:'soldier',xp:4,lv:2,ups:['dmg'],wound:2,sk:2,jk:3,pn:2,hair:'#1b1b1b',cap:'#3a4452',perks:['quick']},
              {n:'Ines',cls:'trapper',xp:0,lv:1,ups:[],wound:0,sk:3,jk:4,pn:3,hair:'#2b2118',lh:true,perks:['frugal']});
  G.traps={bear:3,mine:2,gas:4,wire:2};G.food=23;G.mats=34;G.ammo=148;G.xs.molotov=4;G.xs.fuel=30;G.xs.bolt=14;G.parts.push('scope','extmag','suppressor','foregrip');G.rs.ap=18;G.rs.hp=10;G.cond.ak=62;G.cond.shotgun=22;G.pfx.ak='tuned';G.pfx.lever='rusty';
  G.relics=['hunter','stim','rosary','hound'];G.noise=2;G.morale=72;G.kits.prefab=1;G.prepDone=false;})()"""
CROWD="""(()=>{const n=__dh.N;n.banner=0;n.sched=[];for(let i=0;i<20;i++){n.sched.push(n.t+.01);}})()"""
SPREAD="""(()=>{const n=__dh.N;n.zs.forEach((z,i)=>{z.x=40+((i*53)%Math.max(60,__dh.bxAt(z.y)-60));});})()"""
AIM="(()=>{const n=__dh.N;if(!n||!n.zs.length)return;const z=n.zs.reduce((b,q)=>q.x>b.x?q:b,n.zs[0]);const h=__dh.zHead(z);__dh.setBot({ax:h[0],ay:h[1],fire:true,tap:true});})()"
MIX="""(()=>{const n=__dh.N;for(const t of['crawler','spitter','screamer','bloater','riot','armored','fat','runner']){const z=__dh.spawnZ(t,{extra:1,x:60+Math.random()*180});}
  const e=__dh.spawnZ('normal',{extra:1,x:200});e.elite=true;e.aff='explosive';const e2=__dh.spawnZ('runner',{extra:1,x:120});e2.elite=true;e2.aff='swift';})()"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':W,'height':H},device_scale_factor=2,has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(url);pg.wait_for_timeout(1500)
    s=lambda n:pg.screenshot(path=f'{out}/{n}_{W}x{H}.png')
    ev=pg.evaluate
    s('01_menu')
    ev("__dh.state='menu';__dh.newGame()");pg.wait_for_timeout(400);ev(SETUP);ev("__dh.tick(0);__dh.tick(1);__dh.repairPlus();__dh.G.ui=null");pg.wait_for_timeout(500);s('02_day_plan')
    ev("__dh.G.ui={k:'event',id:'rivals',st:'ask',ctx:{},pre:[],lines:[]}");pg.wait_for_timeout(300);s('03_event')
    ev("__dh.G.ui={k:'event',id:'trader',st:'ask',ctx:__dh.EV.trader.init(),pre:[{ic:'food',s:'-8 ammo',bad:1},{ic:'food',s:'+6 food'}],lines:[]}");pg.wait_for_timeout(300);s('04_trader')
    ev("__dh.G.ui={k:'boon',opts:['hunter','bell','powder']}");pg.wait_for_timeout(300);s('05_boon')
    ev("__dh.G.ui={k:'fort'}");pg.wait_for_timeout(300);s('06_fortify')
    ev("__dh.G.ui={k:'level',n:'Mara'}");pg.wait_for_timeout(300);s('07_level')
    ev("__dh.G.ui={k:'relics'}");pg.wait_for_timeout(300);s('08_relics')
    ev("__dh.G.ui=null;__dh.runDayNow();__dh.toPrep()");pg.wait_for_timeout(600);s('09_armory')
    ev("__dh.PG.bench=true");pg.wait_for_timeout(300);s('10_workbench')
    ev("(()=>{const b=document;})()");
    ev("__dh.PG.bench=false;__dh.PG.target=1");pg.wait_for_timeout(900)
    ev("__dh.placeTrap('bear',300,300);__dh.placeTrap('mine',380,340);__dh.placeTrap('gas',260,200);__dh.placeTrap('wire',430,250)");pg.wait_for_timeout(300);s('11_traps')
    ev("__dh.G.forts=['wire','spikes','tower'];__dh.startNight()");pg.wait_for_timeout(800);s('12_night_banner')
    ev(CROWD);pg.wait_for_timeout(500);ev(SPREAD);ev(MIX);pg.wait_for_timeout(2200);ev(AIM);pg.wait_for_timeout(300);s('13_night_mixed')
    pg.wait_for_timeout(600);ev(AIM);pg.wait_for_timeout(250);s('14_night2')
    ev("__dh.setBot(null);__dh.N.zs.forEach(z=>z.dead=true);__dh.N.zs.length=0;__dh.N.sched.length=0;__dh.N.spawned=__dh.N.total");pg.wait_for_timeout(800);s('15_dawn')
    # boss night
    ev("(()=>{const G=__dh.G,n=G.world.nodes.find(x=>x.layer===2);n.boss='butcher';n.tags=['lair'];G.at=n.id;G.town=__dh.mk(n);G.bar=G.town.barMax;G.state=null;__dh.state='day';G.ui=null;G.evq=[];G.arrive=null;__dh.toPrep();__dh.startNight();const N=__dh.N;N.banner=0;N.t=17;})()")
    pg.wait_for_timeout(900);ev(CROWD);pg.wait_for_timeout(2600);ev(AIM);pg.wait_for_timeout(300);s('16_boss_butcher')
    ev("__dh.setBot(null);(()=>{const n=__dh.N;n.paused=true;})()");pg.wait_for_timeout(200);s('17_pause');ev("__dh.N.paused=false;__dh.N.zs.forEach(z=>z.dead=true);__dh.N.zs.length=0;__dh.N.sched.length=0;__dh.N.spawned=__dh.N.total;__dh.N.bossSpawned=true")
    ev("__dh.state='day';__dh.G.lvq=[];__dh.G.food=60;__dh.G.ui=null;__dh.G.evq=[];__dh.G.arrive=null;__dh.G.tick=[];__dh.G.phase='day'");pg.wait_for_timeout(400);s('18_day_tags')
    ev("__dh.G.lvq=[];__dh.G.pendingBoon=0;__dh.G.evq=[];__dh.G.ui=null;__dh.openWorld()");pg.wait_for_timeout(400);ev("(()=>{const e=__dh.outRoutes()[0];__dh.G.sel=e.b;})()");pg.wait_for_timeout(300);s('19_world')
    ev("__dh.WM.key=true");pg.wait_for_timeout(300);s('19b_map_key');ev("__dh.WM.key=false")
    ev("__dh.G.ui=null;(()=>{const e=__dh.outRoutes()[0];__dh.doTravel(e);})()");pg.wait_for_timeout(500);s('20_arrive')
    ev("__dh.state='help'");pg.wait_for_timeout(300);s('21_help')
    print('errors:',errs)
    b.close()
