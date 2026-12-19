// Full-run balance bot. Usage: node tests/sim.js [runs] [skill 0..1]
const {dh,step}=require('./harness');
const runs=+process.argv[2]||5,skill=process.argv[3]!==undefined?+process.argv[3]:.6;
step(3);
const ST=dh.STAGES;
function nextCost(G){const o=ST[G.town.stage+1];return o?Math.min(...o.map(x=>x.trav)):0;}
function dayPlan(G){
  // search by value until hours run out; repair when the barricade is weak
  const T=G.town;
  const BTd=dh.BT;
  const val=b=>{const L=BTd[b.type].loot,sw=G.supplies<nextCost(G)+2?3.2:.8,ww=G.weapons.length<4+T.stage?1:.5,cw=G.crew.length<4?1:.2;return (L.sup*1.5*sw+L.surv*6*cw+L.wp*8*ww+L.trap*2)/b.hours;}; // building-type priors only, like a player reading the symbols
  let guard=0;
  while(G.hours>0&&guard++<30){
    const need=nextCost(G)+1;
    if(G.bar<T.barMax*.55&&G.hours>=2){dh.repairHour();continue;}
    let cand=T.bs.filter(b=>!b.searched&&b.hours<=G.hours).sort((a,b)=>val(b)-val(a));
    if(!cand.length){ if(G.bar<T.barMax){dh.repairHour();continue;} break;}
    const b=cand[0];dh.searchNow(T.bs.indexOf(b));
  }
}
function placeTraps(G){
  G.placed=[];
  const kinds=['mine','bear','gas'];let xs=[90,130,170,210,250,290];
  for(const k of kinds){let left=G.traps[k];while(left>0&&xs.length){const y=dh.LANE_T+40+Math.random()*180;dh.placeTrap(k,dh.bxAt(y)-xs.shift(),y);left--;}}
}
function playNight(G){
  let t=0,acc=0;
  while(dh.state==='night'&&t++<400000){
    const n=dh.N;
    if(n&&n.zs.length&&n.banner<=0){
      if(!n._z||n._z.dead||t%12===0)n._z=n.zs.reduce((b,q)=>q.x>b.x?q:b,n.zs[0]);   // retarget ~2.5x/s like a person
      const z=n._z;
      const sd=(1-skill)*28,hd=dh.zHead(z);const ax=hd[0]+(Math.random()-.5)*sd*2,ay=hd[1]+8*z.s+(Math.random()-.5)*sd*2;
      dh.setBot({ax,ay,fire:true,tap:(t%8===0)});   // ~3.7 taps/s at 30fps; auto weapons just hold
    }else dh.setBot({ax:300,ay:300,fire:false});
    dh.update(1/30);
    // swap away if main is empty and not reloading
    const P=n&&n.P;if(P&&P.slots[1]&&P.mags[P.slots[n.slot]]===0&&P.mags[P.slots[1-n.slot]]>0){/* bot swap */}
  }
  dh.setBot(null);
}
function runOnce(verbose){
  dh.state='menu';dh.newGame();const G=dh.G;let loops=0;const trace=[];
  while((dh.state==='day'||dh.state==='prep'||dh.state==='dawn'||dh.state==='night'||dh.state==='travel')&&loops++<400){
    const s=dh.state;
    if(s==='day'){
      dayPlan(G);
      const T=G.town,cost=nextCost(G),opts=ST[T.stage+1];
      const left=T.bs.filter(b=>!b.searched).length;
      const done=left===0||T.nights>=3||(G.supplies>=cost+2&&T.nights>=2);
      if(opts&&done&&G.supplies>=cost&&G.hours>=0){
        // pick affordable route; prefer the short one, safer
        const aff=opts.filter(o=>o.trav<=G.supplies&&G.day+o.trav<=30);
        if(aff.length){const o=aff.sort((a,b)=>a.trav-b.trav)[0];trace.push(T.n+'>'+o.n+' d'+G.day);dh.doTravel(o);continue;}
      }
      dh.toPrep();
    }else if(s==='prep'){dh.autoLoadout();placeTraps(G);dh.startNight();}
    else if(s==='night'){playNight(G);}
    else if(s==='dawn'){trace.push('  night@'+G.town.n+' n'+G.town.nights+' bar '+G.bar+'/'+G.town.barMax+' crew '+G.crew.length+' sup '+G.supplies+' wp '+G.weapons.length+' d'+G.day);dh.state='day';}
    else break;
  }
  const out=dh.state==='win'?'WIN':('LOSE:'+(dh.G.reason||'?'));
  if(verbose)console.log(trace.join('\n'));
  return {out,day:G.day,town:G.town.n,stage:G.town.stage,crew:G.crew.length,wp:G.weapons.length,sup:G.supplies};
}
const res=[];for(let r=0;r<runs;r++){const x=runOnce(runs===1);res.push(x);console.log(JSON.stringify(x));}
console.log('wins',res.filter(r=>r.out==='WIN').length+'/'+res.length,'skill',skill);
