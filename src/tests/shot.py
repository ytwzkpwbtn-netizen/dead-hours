# Screenshots at phone size: python3 tests/shot.py [w] [h]  (needs playwright + google-chrome)
import sys,os,time
from playwright.sync_api import sync_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 390
H=int(sys.argv[2]) if len(sys.argv)>2 else 844
out=os.path.join(os.path.dirname(__file__),'..','..','shots');os.makedirs(out,exist_ok=True)
url='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..','index.html'))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':W,'height':H},device_scale_factor=2,has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(url);pg.wait_for_timeout(600)
    s=lambda n:pg.screenshot(path=f'{out}/{n}_{W}x{H}.png')
    s('1_menu')
    pg.evaluate("__dh.state='help'");pg.wait_for_timeout(200);s('2_help')
    pg.evaluate("__dh.state='menu';__dh.newGame();const G=__dh.G;G.day=3;G.hour=10;G.food=7;G.wood=14;G.med=2;G.ammo={p:44,s:12,r:6};G.surv.push({n:'Mara',hp:62,max:100});G.surv[1].hp=40;G.owned=['pistol','shotgun','rifle'];G.slots=['shotgun','pistol'];G.barLvl=2;G.stock=[.9,.5,.3,.7,1,.2,.6,.4];G.log=['Corner Store: +2 food, +14 9mm','Ambush! 2 zombies. Spent 6 rounds.','Sam took 9 damage.','Hospital: +3 meds, +1 food'];")
    pg.wait_for_timeout(300);s('3_day')
    pg.evaluate("__dh.startSearch(5)");pg.wait_for_timeout(350);s('3b_searching')
    pg.wait_for_timeout(900)
    pg.evaluate("__dh.G.hour=9;__dh.startNight()");pg.wait_for_timeout(500);s('4_night_banner')
    pg.wait_for_timeout(2600)
    pg.evaluate("__dh.setBot({ax:195,ay:120,fire:true,fix:false})");pg.wait_for_timeout(11000)
    s('5_night')
    pg.evaluate("__dh.N.paused=true");pg.wait_for_timeout(200);s('6_pause');pg.evaluate("__dh.N.paused=false")
    pg.evaluate("__dh.setBot(null);__dh.N.zs.length=0;__dh.N.spawned=__dh.N.total;");pg.wait_for_timeout(500);s('7_dawn')
    pg.evaluate("__dh.G.surv.forEach(s=>s.hp=0);__dh.state='over'");pg.wait_for_timeout(200);s('8_over')
    print('errors:',errs)
    b.close()
