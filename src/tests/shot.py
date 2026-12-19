# Landscape screenshots of every screen: python3 tests/shot.py [w] [h]   (needs playwright + google-chrome)
import sys,os
from playwright.sync_api import sync_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 844
H=int(sys.argv[2]) if len(sys.argv)>2 else 390
out=os.path.join(os.path.dirname(__file__),'..','..','shots');os.makedirs(out,exist_ok=True)
url='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..','index.html'))
SETUP="""(()=>{const G=__dh.G;G.weapons.push('revolver','shotgun','uzi','rifle','chainsaw','ak');G.newW=['ak'];
  G.crew.push({n:'Mara',sk:1,jk:1,pn:1,hair:'#5a3a1e',lh:true,perks:['carpenter','marksman']},{n:'Dex',sk:2,jk:3,pn:2,hair:'#1b1b1b',cap:'#3a4452',perks:['quick']},{n:'Ines',sk:3,jk:4,pn:3,hair:'#2b2118',lh:true,perks:['frugal','scavenger']});
  G.traps={bear:3,mine:2,gas:4};G.food=23;G.mats=14;G.ammo=148;G.prepDone=false;})()"""
CROWD="""(()=>{const n=__dh.N;n.banner=0;n.sched=[];for(let i=0;i<18;i++){n.sched.push(n.t+.01);}})()"""
SPREAD="""(()=>{const n=__dh.N;n.zs.forEach((z,i)=>{z.x=40+((i*53)%Math.max(60,__dh.bxAt(z.y)-60));});})()"""
AIM="(()=>{const n=__dh.N;if(!n||!n.zs.length)return;const z=n.zs.reduce((b,q)=>q.x>b.x?q:b,n.zs[0]);const h=__dh.zHead(z);__dh.setBot({ax:h[0],ay:h[1],fire:true,tap:true});})()"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':W,'height':H},device_scale_factor=2,has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(url);pg.wait_for_timeout(1500)
    s=lambda n:pg.screenshot(path=f'{out}/{n}_{W}x{H}.png')
    ev=pg.evaluate
    s('01_menu')
    ev("__dh.state='menu';__dh.newGame()");pg.wait_for_timeout(500);s('02_day_start')
    ev(SETUP);ev("__dh.tick(0);__dh.tick(1);__dh.repairPlus();__dh.repairPlus()");pg.wait_for_timeout(400);s('03_day_plan')
    ev("__dh.pressGo()");pg.wait_for_timeout(300);s('04_confirm')
    ev("__dh.G.ui=null;__dh.runDay()");pg.wait_for_timeout(450);s('05_working')
    pg.wait_for_timeout(4500);s('06_report')
    ev("__dh.G.ui=null;__dh.toPrep()");pg.wait_for_timeout(600);s('07_armory')
    ev("(()=>{const g=__dh.armGeom(),t=__dh.rackTiles(g).find(t=>t.id==='ak');const p=__dh.down(t.x+t.w/2,t.y+t.h/2);window.__p=p;const sk=__dh.socketRects(g)[2];p.x=sk.x+sk.w/2+6;p.y=sk.y+sk.h/2-4;})()");pg.wait_for_timeout(350);s('08_armory_drag')
    ev("__dh.up(window.__p)");pg.wait_for_timeout(200)
    ev("__dh.PG.info=0");pg.wait_for_timeout(300);s('09_perks');ev("__dh.PG.info=-1")
    ev("__dh.PG.target=1");pg.wait_for_timeout(900)
    ev("__dh.placeTrap('bear',300,300);__dh.placeTrap('mine',380,340);__dh.placeTrap('gas',260,200);__dh.placeTrap('gas',430,250)");pg.wait_for_timeout(300);s('10_traps')
    ev("(()=>{const r=__dh.trayRects()[0];const p=__dh.down(r.x+r.w/2,r.y+r.h/2);window.__p=p;p.x=340;p.y=210;})()");pg.wait_for_timeout(350);s('11_traps_drag')
    ev("__dh.up(window.__p)");pg.wait_for_timeout(200)
    ev("__dh.startNight()");pg.wait_for_timeout(800);s('12_night_banner')
    ev(CROWD);pg.wait_for_timeout(500);ev(SPREAD);pg.wait_for_timeout(2500);ev(AIM);pg.wait_for_timeout(300);s('13_night')
    ev("__dh.N.ammo=0");pg.wait_for_timeout(900);s('14_night_noammo')
    ev("__dh.setBot(null);__dh.N.paused=true");pg.wait_for_timeout(200);s('15_pause');ev("__dh.N.paused=false")
    ev("__dh.N.ammo=60;__dh.G.food=2;__dh.N.zs.forEach(z=>z.dead=true);__dh.N.zs.length=0;__dh.N.sched.length=0;__dh.N.spawned=__dh.N.total");pg.wait_for_timeout(800);s('16_dawn')
    ev("__dh.state='day';__dh.G.food=40;__dh.G.ui=null");pg.wait_for_timeout(400);s('17_day_travel')
    ev("__dh.openWorld()");pg.wait_for_timeout(400);s('18_world')
    ev("(()=>{const e=__dh.outRoutes()[0];__dh.G.sel=e.b;})()");pg.wait_for_timeout(300);s('19_world_sel')
    ev("(()=>{const e=__dh.outRoutes()[0];__dh.doTravel(e);})()");pg.wait_for_timeout(500);s('20_arrive')
    ev("__dh.G.ui=null");pg.wait_for_timeout(300);s('21_town2')
    ev("__dh.state='help'");pg.wait_for_timeout(300);s('22_help')
    ev("__dh.G.reason='starved';__dh.state='over'");pg.wait_for_timeout(300);s('23_over')
    ev("__dh.state='win'");pg.wait_for_timeout(300);s('24_win')
    print('errors:',errs)
    b.close()
