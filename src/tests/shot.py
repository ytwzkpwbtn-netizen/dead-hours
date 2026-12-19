# Landscape screenshots: python3 tests/shot.py [w] [h]   (needs playwright + google-chrome)
import sys,os
from playwright.sync_api import sync_playwright
W=int(sys.argv[1]) if len(sys.argv)>1 else 844
H=int(sys.argv[2]) if len(sys.argv)>2 else 390
out=os.path.join(os.path.dirname(__file__),'..','..','shots');os.makedirs(out,exist_ok=True)
url='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..','index.html'))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=b.new_page(viewport={'width':W,'height':H},device_scale_factor=2,has_touch=True)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(url);pg.wait_for_timeout(900)
    s=lambda n:pg.screenshot(path=f'{out}/{n}_{W}x{H}.png')
    ev=pg.evaluate
    s('1_menu')
    ev("__dh.state='help'");pg.wait_for_timeout(150);s('2_help')
    ev("__dh.state='menu';__dh.newGame()");pg.wait_for_timeout(250);s('3_day')
    ev("__dh.openBuilding(0)");pg.wait_for_timeout(150);s('4_confirm')
    ev("__dh.startSearch(0)");pg.wait_for_timeout(500);ev("__dh.G.ui&&__dh.G.ui.k==='search'&&(__dh.G.ui.t=99)");pg.wait_for_timeout(300);s('5_result')
    ev("__dh.G.ui=null;for(let i=1;i<4;i++){try{__dh.searchNow(i)}catch(e){}};__dh.G.ui=null;__dh.G.weapons.push('shotgun','uzi','rifle');__dh.G.crew.push({n:'Mara',sk:1,jk:1,pn:1,hair:'#5a3a1e',cap:null},{n:'Dex',sk:2,jk:3,pn:2,hair:'#1b1b1b',cap:'#3a4f6a'});__dh.G.traps={bear:3,mine:2,gas:4};__dh.G.bar=60;__dh.G.prepDone=false")
    pg.wait_for_timeout(200);s('6_day_mid')
    ev("__dh.toPrep();__dh.placeTrap('bear',250,300);__dh.placeTrap('mine',330,330);__dh.placeTrap('gas',200,280);__dh.placeTrap('gas',400,340)");pg.wait_for_timeout(250);s('7_prep')
    ev("__dh.G.town.stage=3;__dh.startNight()");pg.wait_for_timeout(700);s('8_night_banner')
    pg.wait_for_timeout(2800)
    ev("(()=>{const n=__dh.N;n.total=40;n.sched=[];for(let i=0;i<14;i++)n.sched.push(.05+i*.04);})()")
    pg.wait_for_timeout(1200)
    ev("(()=>{const n=__dh.N;n.zs.forEach((z,i)=>{z.x=60+i*38+Math.random()*10;});})()")
    pg.wait_for_timeout(1500)
    aim="(()=>{const n=__dh.N;if(!n||!n.zs.length)return;const z=n.zs.reduce((b,q)=>q.x>b.x?q:b,n.zs[0]);__dh.setBot({ax:z.x+8,ay:z.y-56*z.s,fire:true,tap:true});})()"
    ev(aim);pg.wait_for_timeout(350);s('9_night')
    pg.wait_for_timeout(700);ev(aim);pg.wait_for_timeout(250);s('10_night2')
    ev("__dh.setBot(null);__dh.N.paused=true");pg.wait_for_timeout(200);s('11_pause');ev("__dh.N.paused=false")
    ev("__dh.N.zs.length=0;__dh.N.sched.length=0;__dh.N.spawned=__dh.N.total");pg.wait_for_timeout(500);s('12_dawn')
    ev("__dh.state='day';__dh.G.supplies=5;__dh.toTravel()");pg.wait_for_timeout(250);s('13_travel')
    ev("__dh.G.reason='overrun';__dh.state='over'");pg.wait_for_timeout(200);s('14_over')
    ev("__dh.state='win'");pg.wait_for_timeout(200);s('15_win')
    print('errors:',errs)
    b.close()
