# Landscape screenshots: python3 tests/shot.py [w] [h] [interiors]   (needs playwright + google-chrome)
import sys,os
from playwright.sync_api import sync_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 844
H=int(sys.argv[2]) if len(sys.argv)>2 else 390
ALL=len(sys.argv)>3
out=os.path.join(os.path.dirname(__file__),'..','..','shots');os.makedirs(out,exist_ok=True)
url='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..','index.html'))
SETUP="""(()=>{const G=__dh.G;G.weapons.push('shotgun','uzi','rifle','ak');G.crew.push({n:'Mara',sk:1,jk:1,pn:1,hair:'#5a3a1e',lh:true},{n:'Dex',sk:2,jk:3,pn:2,hair:'#1b1b1b',cap:'#3a4452'},{n:'Ines',sk:3,jk:4,pn:3,hair:'#2b2118',lh:true});G.traps={bear:3,mine:2,gas:4};G.prepDone=false;})()"""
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
    s('1_menu')
    ev("__dh.state='menu';__dh.newGame()");pg.wait_for_timeout(500);s('3_day')
    ev("__dh.openBuilding(0)");pg.wait_for_timeout(400);s('4_confirm')
    ev("__dh.G.ui=null;"+SETUP);ev("__dh.toPrep();__dh.placeTrap('bear',300,300);__dh.placeTrap('mine',380,340);__dh.placeTrap('gas',260,200);__dh.placeTrap('gas',420,260)");pg.wait_for_timeout(500);s('7_prep')
    ev("__dh.startNight()");pg.wait_for_timeout(800);s('8_night_banner')
    ev(CROWD);pg.wait_for_timeout(500);ev(SPREAD);pg.wait_for_timeout(2500);ev(AIM);pg.wait_for_timeout(300);s('9_night')
    pg.wait_for_timeout(900);ev(AIM);pg.wait_for_timeout(250);s('10_night2')
    ev("__dh.setBot(null);__dh.N.paused=true");pg.wait_for_timeout(200);s('11_pause');ev("__dh.N.paused=false")
    ev("__dh.N.zs.forEach(z=>z.dead=true);__dh.N.zs.length=0;__dh.N.sched.length=0;__dh.N.spawned=__dh.N.total");pg.wait_for_timeout(700);s('12_dawn')
    ev("__dh.state='day';__dh.G.supplies=5;__dh.toTravel()");pg.wait_for_timeout(300);s('13_travel')
    ev("__dh.G.reason='overrun';__dh.state='over'");pg.wait_for_timeout(300);s('14_over')
    ev("__dh.state='win'");pg.wait_for_timeout(300);s('15_win')
    if ALL:
        for stage,opt in [(1,0),(1,1),(2,0),(2,1),(3,0),(3,1),(4,0)]:
            ev(f"(()=>{{__dh.newGame();{SETUP};const o=__dh.STAGES[{stage}][{opt}];__dh.G.supplies=9;__dh.doTravel(o);__dh.G.town.stage={stage};__dh.toPrep();__dh.startNight();}})()")
            pg.wait_for_timeout(400);ev(CROWD);pg.wait_for_timeout(400);ev(SPREAD);pg.wait_for_timeout(2200);ev(AIM);pg.wait_for_timeout(300)
            s('int_'+ev("__dh.G.town.inside"))
    print('errors:',errs)
    b.close()
