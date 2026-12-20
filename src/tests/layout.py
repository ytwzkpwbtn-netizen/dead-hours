# Checks that buttons never overlap or leave the screen at several phone sizes.  python3 tests/layout.py
import os
from playwright.sync_api import sync_playwright
url='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..','index.html'))
SIZES=[(568,320),(667,375),(740,360),(812,375),(844,390),(932,430),(1024,600)]
SET="""(()=>{const G=__dh.G;G.relics=['hunter','stim','rosary','hound','smith','powder'];G.noise=3;G.crew.push({n:'Mara',cls:'medic',xp:0,lv:1,ups:[],wound:1,sk:1,jk:1,pn:1,hair:'#222',perks:['quick']},{n:'Dex',cls:'soldier',xp:0,lv:1,ups:[],wound:0,sk:1,jk:2,pn:1,hair:'#222',perks:['tough']});G.food=999;G.hunger=1;G.ui=null;G.evq=[];G.lvq=[];G.arrive=null;G.pendingBoon=0;G.repairH=2;})()"""
CHECK="""(()=>{const bs=__dh.btns().filter(b=>!b.map&&!b.over&&b.fn&&b.w<__dh.VW()*.9&&b.h<__dh.VH()*.9),out=[],ov=[];
 const W=__dh.VW(),H=__dh.VH();for(const b of bs){if(b.x<-1||b.y<-1||b.x+b.w>W+1||b.y+b.h>H+1)out.push([Math.round(b.x),Math.round(b.y),Math.round(b.w),Math.round(b.h)]);}
 for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){const a=bs[i],c=bs[j],w=Math.min(a.x+a.w,c.x+c.w)-Math.max(a.x,c.x),h=Math.min(a.y+a.h,c.y+c.h)-Math.max(a.y,c.y);const inside=(p,q)=>p.x>=q.x-1&&p.y>=q.y-1&&p.x+p.w<=q.x+q.w+1&&p.y+p.h<=q.y+q.h+1;if(w>3&&h>3&&!inside(a,c)&&!inside(c,a))ov.push([[Math.round(a.x),Math.round(a.y),Math.round(a.w),Math.round(a.h)],[Math.round(c.x),Math.round(c.y),Math.round(c.w),Math.round(c.h)]]);}
 return{n:bs.length,out,ov,vw:W,vh:H};})()"""
bad=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for w,h in SIZES:
        pg=b.new_page(viewport={'width':w,'height':h},has_touch=True);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(url);pg.wait_for_timeout(700);pg.evaluate("__dh.state='menu';__dh.newGame()");pg.wait_for_timeout(250);pg.evaluate(SET)
        res={}
        pg.evaluate("__dh.G.phase='day';__dh.state='day'");pg.wait_for_timeout(300);res['day']=pg.evaluate(CHECK)
        pg.evaluate("__dh.openWorld();(()=>{const e=__dh.outRoutes()[0];__dh.G.sel=e.b;})()");pg.wait_for_timeout(300);res['world']=pg.evaluate(CHECK)
        pg.evaluate("__dh.WM.key=true");pg.wait_for_timeout(250);res['key']=pg.evaluate(CHECK);pg.evaluate("__dh.WM.key=false;__dh.state='day'")
        pg.evaluate("__dh.runDayNow();__dh.toPrep()");pg.wait_for_timeout(600);res['armory']=pg.evaluate(CHECK)
        line=[]
        for k,v in res.items():
            if v['out'] or v['ov']:bad+=1;line.append('%s: %d offscreen, %d overlapping %s %s'%(k,len(v['out']),len(v['ov']),v['out'][:2],v['ov'][:2]))
        print('%dx%d (game %dx%d):'%(w,h,res['day']['vw'],res['day']['vh']),'ok' if not line else '; '.join(line),errs or '')
        pg.close()
    b.close()
print('PROBLEMS' if bad else 'LAYOUT OK')
