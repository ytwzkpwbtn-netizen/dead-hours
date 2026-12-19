// Full-run balance bot. Usage: node tests/sim.js [runs] [skill 0..1] [verbose]
// It plans each day from building-type priors only (like a player reading the map icons), never from hidden loot.
const {dh,step}=require('./harness');
const runs=+process.argv[2]||5,skill=process.argv[3]!==undefined?+process.argv[3]:.6,verbose=!!process.argv[4];
step(3);
const BTd=dh.BT;
const ev=(s)=>s?s[0]*(s[1]+s[2])/2:0;
function shortest(G,from){const W=G.world,memo={};const f=id=>{if(memo[id]!==undefined)return memo[id];const n=W.nodes[id];if(n.final)return memo[id]=0;let b=1e9;for(const e of W.edges)if(e.a===id)b=Math.min(b,e.days+f(e.b));return memo[id]=b;};return f(from);}
function needFood(G){const outs=dh.outRoutes();const c=outs.length?Math.min(...outs.map(e=>dh.travelCost(e.days))):0;return c+dh.eatersOn(G.day+1)*2;}
function value(G,b){const d=BTd[b.type],tier=G.town.tier,diff=G.town.diff;
  // weigh each resource by how far short of a sensible target the group is, like a player juggling all three
  const foodT=needFood(G)+dh.eatersOn(G.day+1)*2,ammoT=50+35*diff,matsT=Math.ceil((G.town.barMax-G.bar)/dh.repairRate())+5;
  const wf=G.food<needFood(G)?3:G.food<foodT?1.4:.35,wa=G.ammo<ammoT*.6?.32:G.ammo<ammoT?.16:.04,wm=G.mats<matsT?1.1:.3;
  const ws=G.crew.length<2?40:G.crew.length<4?24:1,ww=G.weapons.length<3+G.town.stage?11:4;
  return(ev(d.food)*wf*(1+.08*(tier-1))+ev(d.mats)*wm+ev(d.ammo)*wa*(1+.08*(tier-1))+(d.surv||0)*ws+(d.wp||0)*ww+(d.trap||0)*4)/b.hours;}
function planDay(G){
  const T=G.town;G.tick=[];G.repairH=0;
  const rate=dh.repairRate(),gap=T.barMax-G.bar;
  if(gap>T.barMax*.35){G.repairH=Math.min(dh.maxRepairH(),dh.freeHours());}
  let guard=0;
  while(guard++<20){const free=dh.freeHours();const c=T.bs.map((b,i)=>({b,i})).filter(o=>!o.b.searched&&!G.tick.includes(o.i)&&o.b.hours<=free).sort((p,q)=>value(G,q.b)-value(G,p.b));if(!c.length)break;G.tick.push(c[0].i);}
  const left=Math.min(dh.freeHours(),dh.maxRepairH()-G.repairH);if(left>0)G.repairH+=left;
}
function rdays(G,e){return e.days+(e.type==='washed'&&G.mats<e.clear?1:0);}
function routeScore(G,e){const n=G.world.nodes[e.b],weak=G.crew.length<3||G.ammo<150;let s=rdays(G,e)+shortest(G,e.b);
  if(n.tags.includes('quarantine')&&weak)s+=5;if(n.boss&&!n.final&&weak)s+=5;if(n.tags.includes('haven'))s-=1.5;if(n.tags.includes('market')&&G.food<needFood(G)+8)s-=1;
  if(n.tags.includes('hospital')&&G.crew.some(c=>c.wound))s-=1;if(n.tags.includes('depot')&&!weak)s-=1;return s;}
function shouldTravel(G){
  if(!dh.canTravel())return null;const T=G.town,here=G.at;
  const slack=30-G.day-shortest(G,here),searched=T.bs.filter(b=>b.searched).reduce((a,b)=>a+b.hours,0)/T.bs.reduce((a,b)=>a+b.hours,0);
  const ok=dh.outRoutes().filter(e=>dh.routeOk(e)&&G.day+rdays(G,e)+shortest(G,e.b)<=30);if(!ok.length)return null;
  const comfy=G.food>=Math.min(...ok.map(e=>dh.travelCost(rdays(G,e))))+dh.eatersOn(G.day+1)*2;
  const go=slack<=2||searched>.78||(T.nights>=2&&comfy)||(T.nights>=3);
  if(!go)return null;
  ok.sort((a,b)=>routeScore(G,a)-routeScore(G,b));return slack<7?ok[0]:(Math.random()<.8?ok[0]:ok[ok.length-1]);
}
function placeTraps(G){G.placed=[];for(const k of['mine','bear','gas','wire'])for(let n=0;n<G.traps[k];n++){for(let t=0;t<30;t++){const y=dh.LANE_T+10+Math.random()*(dh.LANE_B-dh.LANE_T-20),x=dh.bxAt(y)-60-Math.random()*240;if(dh.trapOk(x,y)){dh.placeTrap(k,x,y);break;}}}}
// handle every popup the way a reasonable player would
function autoUI(G){
  let guard=0;
  while(guard++<60){dh.pumpEvents();const u=G.ui;if(!u)break;
    if(u.k==='event'){
      if(u.st==='result'){G.ui=null;continue;}
      const ops=dh.EV[u.id].opts(u.ctx),ok=ops.map((o,i)=>({o,i})).filter(x=>!(x.o.dis&&x.o.dis()));let ch=null;
      if(u.id==='trader'){u.deals=(u.deals||0)+1;const needF=G.food<needFood(G)+6;const want=ok.find(x=>u.deals<4&&x.o.s.startsWith('Get')&&((needF&&/food/.test(x.o.s))||(G.ammo<90&&/ammo/.test(x.o.s)&&!/ammo/.test(x.o.t))||(G.mats<14&&/materials/.test(x.o.s)&&!/materials/.test(x.o.t)))&&!(/food/.test(x.o.t)&&needF));
        ch=want||ok[ok.length-1];}
      else{const risky=ok.filter(x=>!x.o.safe),safe=ok.filter(x=>x.o.safe);ch=(risky.length&&Math.random()<.35+skill*.35)?risky[Math.floor(Math.random()*risky.length)]:(safe[0]||ok[0]);}
      if(!ch){G.ui=null;continue;}dh.evChoose(ch.i);}
    else if(u.k==='boon'){const id=u.opts.find(k=>!dh.RELICS[k].curse)||u.opts[0];dh.takeRelic(id);}
    else if(u.k==='level'){const c=G.crew.find(x=>x.n===u.n);if(c)dh.levelUp(c,Math.random()<.5?'dmg':'twice');else G.ui=null;}
    else G.ui=null;
  }
}
function tidyGear(G){
  validate:{dh.validateLoad();}
  const main=G.load.you[0];
  if(main){for(const s of['muzzle','optic','mag','grip']){const have=Object.keys(dh.PARTS).some(k=>dh.PARTS[k].slot===s&&G.parts.includes(k));if(have&&!(G.att[main]||{})[s])dh.cyclePart(main,s);}}
  for(const id of G.weapons){const c=G.cond[id]===undefined?100:G.cond[id];if(c<45&&(G.mats>=6||dh.hasCls?false:false))dh.overhaul(id);}
  for(const id of G.weapons)if((G.cond[id]===undefined?100:G.cond[id])<45&&G.mats>=8)dh.overhaul(id);
  const rk=['ap','hp','inc'].find(k=>G.rs[k]>=12);if(rk&&main&&!dh.WEAPONS[main].inf&&!dh.WEAPONS[main].res&&!dh.WEAPONS[main].aoe)G.wround[main]=rk;
  if(G.kits.turret>0)G.deploy='turret';else if(G.kits.fence>0&&G.kits.gen>0)G.deploy='fence';
}
function planForts(G){
  if(G.mats>=30)for(const k of['wire','spikes','second','gate']){if(G.forts.length+G.fortPlan.length>=3)break;if(!G.forts.includes(k)&&!G.fortPlan.includes(k)&&dh.FORTS[k].h<=dh.freeHours()&&G.mats-G.repairH-G.fortPlan.reduce((a,x)=>a+dh.FORTS[x].m,0)>=dh.FORTS[k].m+12)dh.toggleFort(k);}
}
function playNight(G,stats){
  let t=0;
  while(dh.state==='night'&&t++<400000){
    const n=dh.N;
    if(n&&n.zs.length&&n.banner<=0){
      if(!n._z||n._z.dead||t%12===0)n._z=n.zs.reduce((b,q)=>q.x>b.x?q:b,n.zs[0]);
      const z=n._z,sd=(1-skill)*30,hd=dh.zHead(z),ax=hd[0]+(Math.random()-.5)*sd*2,ay=hd[1]+2*z.s+(Math.random()-.5)*sd*2;
      dh.setBot({ax,ay,fire:true,tap:(t%8===0)});
    }else dh.setBot({ax:300,ay:300,fire:false});
    if(n&&n.noAmmo>1.5)stats.dry++;
    dh.update(1/30);
  }
  dh.setBot(null);
}
function runOnce(){
  dh.state='menu';dh.newGame();const G=dh.G;let loops=0;const trace=[],st={dry:0,nights:[],minFood:99,starve:0,desert:0,searches:0,travel:[]};
  while(['day','prep','dawn','night','world'].includes(dh.state)&&loops++<600){
    const s=dh.state;
    if(s==='day'){
      autoUI(G);const e=shouldTravel(G);
      if(e){st.travel.push(G.town.n+'>'+G.world.nodes[e.b].name+' '+e.days+'d d'+G.day+' food '+G.food+'-'+dh.travelCost(e.days));dh.doTravel(e);autoUI(G);continue;}
      autoUI(G);if(dh.state!=='day')continue;planDay(G);planForts(G);st.searches+=G.tick.length;dh.runDayNow();autoUI(G);tidyGear(G);dh.toPrep();
    }else if(s==='prep'){dh.autoLoadout();placeTraps(G);const b0=G.bar,a0=G.ammo,c0=G.crew.length;dh.startNight();const N=dh.N;const info={main:(G.load.you||[]).join('/'),tags:G.town.tags.join('+'),boss:G.town.boss,dang:G.town.dang,noise:G.noise,town:G.town.n,diff:G.town.diff,total:N.total,bar0:b0,barMax:G.town.barMax,ammo0:a0,crew:c0};playNight(G,st);info.bar1=dh.state==='over'?undefined:G.bar;info.ammo1=G.ammo;info.crew1=G.crew.length;info.heads=N.heads/(N.kills||1);info.won=dh.state!=='over';st.nights.push(info);}
    else if(s==='dawn'){st.minFood=Math.min(st.minFood,G.food);if(G.hunger>0)st.starve++;dh.state='day';autoUI(G);}
    else break;
  }
  st.desert=G.deserted;
  const out=dh.state==='win'?'WIN':('LOSE:'+(G.reason||dh.state));
  return{out,day:G.day,layer:G.town.stage,town:G.town.n,crew:G.crew.length,food:G.food,mats:G.mats,ammo:Math.floor(G.ammo),wp:G.weapons.length,st};
}
const res=[];
for(let r=0;r<runs;r++){const x=runOnce();res.push(x);
  if(process.argv[5]==='lossnights'){const l=x.st.nights.filter(n=>!n.won);l.forEach(n=>console.log('LOSTNIGHT',n.town,'d'+n.diff,'dang',n.dang,n.tags||'-','boss',n.boss||'-','z'+n.total,'noise',n.noise,'ammo',n.ammo0,'crew',n.crew,'main',n.main));}
  if(verbose){console.log(x.st.travel.join('\n'));x.st.nights.forEach(n=>console.log('  night',n.town,'d'+n.diff,'z'+n.total,'bar',n.bar0+'>'+n.bar1+'/'+n.barMax,'ammo',n.ammo0+'>'+n.ammo1,'crew',n.crew+'>'+n.crew1));}
  if(!verbose&&x.out!=='WIN'&&process.argv[5])console.log('LOSS',x.out,'layer',x.layer,'day',x.day,'crew',x.crew,'wp',x.wp,'food',x.food,'ammo',x.ammo,'mats',x.mats,x.st.travel.join(' | '));
  if(verbose||!process.argv[5])console.log(JSON.stringify({out:x.out,day:x.day,layer:x.layer,crew:x.crew,food:x.food,mats:x.mats,ammo:x.ammo,wp:x.wp,dry:x.st.dry,hungry:x.st.starve,left:x.st.desert,minFood:x.st.minFood,nights:x.st.nights.length}));}
const W=res.filter(r=>r.out==='WIN').length,avg=k=>(res.reduce((a,r)=>a+r[k],0)/res.length).toFixed(1);
const losses={};res.forEach(r=>{if(r.out!=='WIN')losses[r.out]=(losses[r.out]||0)+1;});
const byLayer={};res.forEach(r=>{if(r.out!=='WIN')byLayer['L'+r.layer]=(byLayer['L'+r.layer]||0)+1;});
const nights=res.flatMap(r=>r.st.nights),dmg=nights.filter(n=>n.bar1!==undefined).map(n=>n.bar0-n.bar1),used=nights.map(n=>n.ammo0-n.ammo1);
const pct=(a,p)=>{const b=a.slice().sort((x,y)=>x-y);return b[Math.floor(b.length*p)]||0;};
console.log('wins',W+'/'+res.length,'skill',skill,'| end avg day',avg('day'),'food',avg('food'),'mats',avg('mats'),'ammo',avg('ammo'),'crew',avg('crew'),'| losses',JSON.stringify(losses),JSON.stringify(byLayer));
const fin=nights.filter(n=>n.diff>=3.7),hs=nights.reduce((a,n)=>a+n.heads,0)/nights.length;
console.log('  final nights won',fin.filter(n=>n.won).length+'/'+fin.length,'| headshot rate',(hs*100).toFixed(0)+'%');
console.log('  minFood avg',(res.reduce((a,r)=>a+r.st.minFood,0)/res.length).toFixed(1),'| runs hungry',res.filter(r=>r.st.starve>0).length,'| deserted',res.reduce((a,r)=>a+r.st.desert,0),'| dry-ammo runs',res.filter(r=>r.st.dry>0).length,
  '| night dmg median',pct(dmg,.5),'p90',pct(dmg,.9),'| ammo/night median',pct(used,.5),'p90',pct(used,.9));
