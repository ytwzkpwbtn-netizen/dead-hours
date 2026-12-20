/* ---------- audio: everything is synthesised; gritty, dry, hard-hitting ----------
   Chain: voices -> out -> soft saturation -> compressor -> speakers, with a short room reverb on a send.
   Each sound is a function SND[name](A, t, v) that schedules its layers on context A.ctx at time t (v = small random variation). */
let AC=null,AUD=null;
function satCurve(k){const n=1024,c=new Float32Array(n),d=Math.tanh(k);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(k*x)/d;}return c;}
function audBuild(ctx,dest){
  const A={ctx,sr:ctx.sampleRate},sr=ctx.sampleRate;
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-15;comp.knee.value=9;comp.ratio.value=6;comp.attack.value=.002;comp.release.value=.2;
  const sat=ctx.createWaveShaper();sat.curve=satCurve(1.5);try{sat.oversample='2x';}catch(e){}
  const mg=ctx.createGain();mg.gain.value=.8;mg.connect(sat);sat.connect(comp);comp.connect(dest);A.out=mg;
  // noise sources: white for cracks and grit, brown for rumble
  const len=Math.floor(sr*3),wb=ctx.createBuffer(1,len,sr),bb=ctx.createBuffer(1,len,sr),w=wb.getChannelData(0),b=bb.getChannelData(0);let last=0;
  for(let i=0;i<len;i++){const x=Math.random()*2-1;w[i]=x;last=(last+.02*x)/1.02;b[i]=last*3.5;}
  A.white=wb;A.brown=bb;
  // a small, dark room: decaying noise that loses its top end as it fades
  const rl=Math.floor(sr*1.3),ib=ctx.createBuffer(2,rl,sr);
  for(let ch=0;ch<2;ch++){const d=ib.getChannelData(ch);let lp=0;for(let i=0;i<rl;i++){const f=i/rl,coef=.55*Math.pow(1-f,1.5)+.03;lp+=((Math.random()*2-1)-lp)*coef;d[i]=lp*Math.pow(1-f,2.6)*(i<sr*.012?.35:1);}}
  const cv=ctx.createConvolver();cv.buffer=ib;const rin=ctx.createGain(),rout=ctx.createGain();rout.gain.value=.55;rin.connect(cv);cv.connect(rout);rout.connect(mg);A.rev=rin;
  return A;
}
function audioInit(){
  if(AC){if(AC.state==='suspended'){try{AC.resume();}catch(e){}}return;}
  if(typeof M!=='undefined'&&M.mute)return;
  try{AC=new(window.AudioContext||window.webkitAudioContext)();AUD=audBuild(AC,AC.destination);if(AC.state==='suspended')AC.resume();}catch(e){AC=null;AUD=null;}
}
// noise burst. o: g peak, a attack, d decay, f [[type,freq,q,freqEnd]...], r reverb send, b brown, at start offset
function N_(A,t,o){
  const c=A.ctx,s=c.createBufferSource();s.buffer=o.b?A.brown:A.white;let n=s;t+=o.at||0;const d=o.d;
  for(const f of(o.f||[])){const q=c.createBiquadFilter();q.type=f[0];q.frequency.setValueAtTime(f[1],t);if(f[3])q.frequency.exponentialRampToValueAtTime(f[3],t+d);if(f[2])q.Q.value=f[2];n.connect(q);n=q;}
  const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(o.g*(A.lv||1),t+(o.a||.001));g.gain.exponentialRampToValueAtTime(.0001,t+d);
  n.connect(g);g.connect(A.out);if(o.r){const r=c.createGain();r.gain.value=o.r;g.connect(r);r.connect(A.rev);}
  s.start(t,Math.random()*(A.white.duration-d-.1));s.stop(t+d+.03);
}
// oscillator. o: w wave, f start hz, f2 end hz, fd glide time, g, a, d, r, vib [rate,depth hz], f filter, at
function T_(A,t,o){
  const c=A.ctx,s=c.createOscillator();s.type=o.w||'sine';t+=o.at||0;const d=o.d;s.frequency.setValueAtTime(o.f,t);if(o.f2)s.frequency.exponentialRampToValueAtTime(Math.max(18,o.f2),t+(o.fd||d));
  if(o.vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=o.vib[0];lg.gain.value=o.vib[1];l.connect(lg);lg.connect(s.frequency);l.start(t);l.stop(t+d+.05);}
  let n=s;for(const f of(o.fl||[])){const q=c.createBiquadFilter();q.type=f[0];q.frequency.setValueAtTime(f[1],t);if(f[2])q.Q.value=f[2];n.connect(q);n=q;}
  const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(o.g*(A.lv||1),t+(o.a||.002));g.gain.exponentialRampToValueAtTime(.0001,t+d);
  n.connect(g);g.connect(A.out);if(o.r){const r=c.createGain();r.gain.value=o.r;g.connect(r);r.connect(A.rev);}
  s.start(t);s.stop(t+d+.03);
}
const arr=(a,b)=>a+Math.random()*(b-a);
const SND={
  // ---- guns: a piercing crack, a snap, the body of the blast, a low thump and a room tail ----
  pistol:(A,t,v)=>{
    N_(A,t,{f:[['highpass',2200,.7]],g:.95,a:.0004,d:.034});
    N_(A,t,{f:[['bandpass',3700*v,.9]],g:.85,a:.0004,d:.06});
    N_(A,t,{f:[['lowpass',1700*v,.7]],g:.3,a:.001,d:.12,r:.55});
    T_(A,t,{f:230*v,f2:58,d:.09,g:.3});
    N_(A,t+.01,{b:1,f:[['lowpass',500,.6]],g:.22,a:.004,d:.3,r:1});
  },
  revolver:(A,t,v)=>{
    N_(A,t,{f:[['highpass',1600,.7]],g:1.05,a:.0004,d:.05});
    N_(A,t,{f:[['bandpass',2700*v,.8]],g:.9,a:.0004,d:.09});
    N_(A,t,{f:[['lowpass',1300*v,.7]],g:.45,a:.001,d:.22,r:.7});
    T_(A,t,{f:160*v,f2:36,d:.2,g:.6});
    N_(A,t,{b:1,f:[['lowpass',220,.6]],g:.4,a:.005,d:.45,r:1.1});
    T_(A,t+.02,{w:'triangle',f:900,f2:650,d:.12,g:.05,r:.3});
  },
  smg:(A,t,v)=>{
    N_(A,t,{f:[['highpass',2800,.7]],g:.8,a:.0004,d:.024});
    N_(A,t,{f:[['bandpass',4300*v,1]],g:.7,a:.0004,d:.042});
    N_(A,t,{f:[['lowpass',2300*v,.7]],g:.28,a:.001,d:.08,r:.3});
    T_(A,t,{f:290*v,f2:90,d:.05,g:.28});
  },
  shotgun:(A,t,v)=>{
    N_(A,t,{f:[['highpass',1200,.7]],g:.95,a:.0004,d:.07});
    N_(A,t,{f:[['bandpass',3000*v,.8]],g:.6,a:.0004,d:.075});
    N_(A,t,{f:[['lowpass',2600,.7,500]],g:.85,a:.001,d:.3,r:.8});
    T_(A,t,{f:125*v,f2:30,d:.32,g:1});
    N_(A,t,{b:1,f:[['lowpass',300,.6]],g:.5,a:.004,d:.55,r:1.2});
  },
  rifle:(A,t,v)=>{
    N_(A,t,{f:[['highpass',2600,.7]],g:1.05,a:.0004,d:.036});
    N_(A,t,{f:[['bandpass',4900*v,1.1]],g:.95,a:.0004,d:.07});
    N_(A,t,{f:[['lowpass',1700*v,.7]],g:.34,a:.001,d:.16,r:.65});
    T_(A,t,{f:200*v,f2:46,d:.12,g:.4});
    N_(A,t+.02,{b:1,f:[['bandpass',700,.7]],g:.28,a:.01,d:.5,r:1.2});
  },
  amr:(A,t,v)=>{
    N_(A,t,{f:[['highpass',1800,.7]],g:1.25,a:.0004,d:.06});
    N_(A,t,{f:[['bandpass',3400*v,.9]],g:1.1,a:.0004,d:.11});
    N_(A,t,{f:[['lowpass',1100,.7,300]],g:.75,a:.001,d:.4,r:.9});
    T_(A,t,{f:105*v,f2:26,d:.42,g:.85});
    N_(A,t,{b:1,f:[['lowpass',180,.6]],g:.6,a:.006,d:.9,r:1.3});
  },
  supp:(A,t,v)=>{
    N_(A,t,{f:[['lowpass',1900*v,.7]],g:.22,a:.001,d:.05});
    N_(A,t,{f:[['bandpass',1500*v,1.3]],g:.26,a:.001,d:.04});
    T_(A,t,{f:170*v,f2:70,d:.05,g:.3});
    N_(A,t+.012,{f:[['bandpass',2600,1]],g:.14,a:.0005,d:.02});
  },
  bow:(A,t,v)=>{
    T_(A,t,{w:'triangle',f:330*v,f2:185,d:.24,g:.2,vib:[38,14],fl:[['lowpass',1600]]});
    N_(A,t,{f:[['bandpass',2600,1.2]],g:.16,a:.0005,d:.03});
    N_(A,t+.01,{f:[['bandpass',1900,.8,800]],g:.09,a:.01,d:.18});
  },
  flare:(A,t,v)=>{
    N_(A,t,{f:[['bandpass',1300,.8]],g:.5,a:.001,d:.07,r:.5});T_(A,t,{f:320,f2:85,d:.09,g:.45});
    N_(A,t+.04,{f:[['highpass',3000,.7]],g:.1,a:.12,d:.6,r:.4});
  },
  nail:(A,t,v)=>{
    T_(A,t,{f:150*v,f2:70,d:.045,g:.4});N_(A,t,{f:[['highpass',3200,.7]],g:.32,a:.0004,d:.016});N_(A,t,{f:[['bandpass',1800,1]],g:.2,a:.0005,d:.03});
  },
  launch:(A,t,v)=>{
    T_(A,t,{f:125*v,f2:42,d:.2,g:.75,r:.4});N_(A,t,{f:[['lowpass',750,.7]],g:.42,a:.001,d:.13,r:.4});N_(A,t,{f:[['bandpass',1500,1]],g:.2,a:.0005,d:.035});
    T_(A,t+.01,{w:'triangle',f:920,f2:700,d:.05,g:.08});
  },
  throw:(A,t,v)=>{
    N_(A,t,{f:[['bandpass',600,.7,1800]],g:.24,a:.05,d:.28});N_(A,t+.02,{f:[['highpass',3000,.6]],g:.05,a:.04,d:.18});
  },
  melee:(A,t,v)=>{
    N_(A,t-.05,{f:[['bandpass',800,.8,2600]],g:.14,a:.03,d:.09});
    N_(A,t,{f:[['bandpass',1800*v,.9]],g:.4,a:.0008,d:.055,r:.2});T_(A,t,{f:165*v,f2:68,d:.1,g:.55});
    T_(A,t,{w:'triangle',f:2300*v,f2:1700,d:.14,g:.05,r:.3});
  },
  saw:(A,t,v)=>{
    T_(A,t,{w:'sawtooth',f:63*v,f2:60,d:.11,g:.22,a:.01,vib:[90,7],fl:[['lowpass',900]]});T_(A,t,{w:'sawtooth',f:65.5*v,d:.11,g:.18,a:.01,fl:[['lowpass',700]]});
    T_(A,t,{w:'square',f:126*v,d:.11,g:.07,a:.01,fl:[['bandpass',500,2]]});N_(A,t,{f:[['highpass',2200,.7]],g:.1,a:.01,d:.1});
  },
  flame:(A,t,v)=>{
    N_(A,t,{f:[['bandpass',520,.5,900]],g:.4,a:.02,d:.16});N_(A,t,{f:[['lowpass',2500,.6]],g:.24,a:.02,d:.14,r:.2});
    for(let i=0;i<3;i++)N_(A,t+arr(0,.1),{f:[['highpass',2500+i*600,1]],g:.08,a:.0005,d:.012});
  },
  boom:(A,t,v)=>{
    T_(A,t,{f:78*v,f2:22,d:1.2,g:1.15,r:.3});T_(A,t,{f:150,f2:40,d:.32,g:.9});
    N_(A,t,{f:[['highpass',800,.7]],g:.85,a:.0006,d:.1});N_(A,t,{f:[['lowpass',2000,.7,200]],g:.95,a:.002,d:.7,r:.9});
    N_(A,t,{b:1,f:[['lowpass',160,.6]],g:.7,a:.01,d:1.5,r:1.3});
    for(let i=0;i<7;i++)N_(A,t+arr(.08,.7),{f:[['bandpass',arr(1800,4500),1.4]],g:arr(.06,.16),a:.0005,d:arr(.015,.04),r:.4});
  },
  // ---- impacts: weight and meat ----
  hit:(A,t,v)=>{
    T_(A,t,{f:arr(135,175),f2:46,d:.1,g:.6});N_(A,t,{f:[['lowpass',520,.7]],g:.38,a:.001,d:.075});N_(A,t,{f:[['bandpass',1250,.7]],g:.2,a:.0008,d:.03});
  },
  head:(A,t,v)=>{
    N_(A,t,{f:[['bandpass',2300*v,.8]],g:.5,a:.0005,d:.04});T_(A,t,{f:arr(170,210),f2:58,d:.09,g:.5});
    N_(A,t+.01,{f:[['bandpass',900,2.2,350]],g:.26,a:.004,d:.1});T_(A,t,{f:520,f2:210,d:.035,g:.16});
  },
  kill:(A,t,v)=>{
    T_(A,t,{f:arr(80,100),f2:32,d:.24,g:.75});N_(A,t,{f:[['lowpass',320,.7]],g:.36,a:.002,d:.2});N_(A,t+.06,{f:[['bandpass',1200,.8]],g:.07,a:.02,d:.15});
  },
  bar:(A,t,v)=>{
    T_(A,t,{f:arr(100,115),f2:52,d:.17,g:.7});N_(A,t,{f:[['bandpass',650*v,.9]],g:.5,a:.001,d:.1});N_(A,t,{f:[['lowpass',320,.7]],g:.36,a:.002,d:.16});
    N_(A,t+.01,{f:[['bandpass',3100,1.5]],g:.05,a:.0005,d:.012});
  },
  splinter:(A,t,v)=>{
    const o=[0,arr(.014,.026),arr(.034,.06)];o.forEach((d,i)=>N_(A,t+d,{f:[['bandpass',arr(1900,3400),1.6]],g:.3-i*.06,a:.0004,d:.016}));T_(A,t,{f:210,f2:90,d:.05,g:.25});
  },
  trap:(A,t,v)=>{
    T_(A,t,{w:'triangle',f:720,f2:430,d:.16,g:.3,r:.3});T_(A,t,{f:1340,f2:1150,d:.22,g:.13,r:.4});T_(A,t,{f:2010,f2:1890,d:.14,g:.06});
    N_(A,t,{f:[['highpass',2500,.7]],g:.45,a:.0004,d:.025});N_(A,t,{f:[['bandpass',1800,1]],g:.35,a:.0005,d:.06});T_(A,t,{f:135,f2:58,d:.11,g:.55});
  },
  reload:(A,t,v)=>{
    N_(A,t,{f:[['highpass',3000,.7]],g:.25,a:.0004,d:.012});T_(A,t,{f:1900,f2:1250,d:.02,g:.1});T_(A,t,{f:170,f2:90,d:.035,g:.22});
    N_(A,t+.07,{f:[['bandpass',1500,.8]],g:.07,a:.01,d:.07});
    N_(A,t+.15,{f:[['bandpass',2300,1]],g:.4,a:.0005,d:.022});T_(A,t+.15,{f:135,f2:72,d:.055,g:.34});N_(A,t+.15,{f:[['highpass',3500,.7]],g:.18,a:.0004,d:.01});
  },
  // ---- the dead ----
  groan:(A,t,v)=>{
    const f0=arr(68,108),d=arr(.9,1.4),c=A.ctx;
    for(const [fq,q,gn] of[[650,3.5,.16],[1150,4.5,.1]])T_(A,t,{w:'sawtooth',f:f0,f2:f0*.7,d:d,g:gn,a:.18,vib:[arr(3.8,5.5),arr(3,6)],fl:[['bandpass',fq,q]],r:.3});
    N_(A,t,{f:[['bandpass',700,.8]],g:.05,a:.2,d:d});
    T_(A,t,{w:'square',f:f0*.5,f2:f0*.4,d:d,g:.06,a:.2,fl:[['lowpass',200]]});
  },
  scream:(A,t,v)=>{
    const c=A.ctx,s=c.createOscillator(),sh=c.createWaveShaper();sh.curve=satCurve(6);s.type='sawtooth';const f1=arr(560,820);
    s.frequency.setValueAtTime(arr(340,420),t);s.frequency.linearRampToValueAtTime(f1,t+.1);s.frequency.exponentialRampToValueAtTime(f1*.38,t+.6);
    const l=c.createOscillator(),lg=c.createGain();l.frequency.value=26;lg.gain.value=55;l.connect(lg);lg.connect(s.frequency);l.start(t);l.stop(t+.7);
    const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1450;bp.Q.value=1.1;const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.2,t+.03);g.gain.exponentialRampToValueAtTime(.0001,t+.62);
    s.connect(sh);sh.connect(bp);bp.connect(g);g.connect(A.out);const r=c.createGain();r.gain.value=.5;g.connect(r);r.connect(A.rev);s.start(t);s.stop(t+.66);
    N_(A,t,{f:[['highpass',2400,.7]],g:.1,a:.02,d:.5});
  },
  // ---- the interface: dry, small, physical ----
  tap:(A,t,v)=>{N_(A,t,{f:[['bandpass',1700,1]],g:.1,a:.0005,d:.016});T_(A,t,{f:250,f2:150,d:.03,g:.15});},
  bad:(A,t,v)=>{T_(A,t,{f:105,f2:48,d:.24,g:.45});N_(A,t,{f:[['lowpass',300,.7]],g:.26,a:.002,d:.16});},
  find:(A,t,v)=>{
    N_(A,t,{f:[['bandpass',3600,1]],g:.1,a:.004,d:.06});N_(A,t+.05,{f:[['bandpass',2500,1]],g:.08,a:.004,d:.09});
    T_(A,t+.04,{f:1320,f2:1290,d:.14,g:.06,r:.3});T_(A,t+.085,{f:1960,f2:1920,d:.12,g:.045,r:.3});
  },
  door:(A,t,v)=>{
    T_(A,t,{w:'sawtooth',f:86,f2:150,d:.34,g:.09,a:.05,fl:[['bandpass',420,5]],vib:[7,6]});
    N_(A,t,{f:[['lowpass',420,.7]],g:.12,a:.08,d:.3});T_(A,t+.26,{f:105,f2:50,d:.16,g:.5});N_(A,t+.26,{f:[['lowpass',280,.7]],g:.3,a:.001,d:.13});
  },
  night:(A,t,v)=>{
    T_(A,t,{f:42,f2:36,d:2.6,g:.5,a:.9,r:.3});T_(A,t,{w:'sawtooth',f:55,d:2.4,g:.12,a:.9,fl:[['lowpass',140]]});
    N_(A,t,{b:1,f:[['lowpass',240,.6]],g:.35,a:.9,d:2.5,r:.6});
    T_(A,t+.6,{f:64,f2:38,d:.16,g:.55});T_(A,t+.85,{f:60,f2:36,d:.18,g:.45});
  },
  dawn:(A,t,v)=>{
    for(const [f,g] of[[98,.075],[117,.06],[147,.05]])T_(A,t,{w:'sawtooth',f,d:2.4,g,a:.8,fl:[['lowpass',560]],r:.4});
    N_(A,t,{b:1,f:[['bandpass',420,.7]],g:.12,a:.6,d:2.4,r:.5});
  },
};
// priority: rapid-fire and background sounds are thinned out when the mix is busy
const SND_GAP={hit:60,head:40,bar:70,kill:50,saw:70,flame:70,splinter:60,groan:260,scream:140,smg:18,pistol:18,rifle:18,nail:18,supp:18,tap:30};
const SND_LVL={pistol:.78,smg:.6,revolver:.95,rifle:.9,supp:.9,nail:.85};
const SND_LOW={hit:1,head:1,bar:1,kill:1,splinter:1,groan:1,tap:1,scream:0};
const lastSfx={};let voices=0;
function sfx(k,v){
  if(!AC||!AUD||(typeof M!=='undefined'&&M.mute))return;const f=SND[k];if(!f)return;
  const now=performance.now(),gap=SND_GAP[k]===undefined?25:SND_GAP[k];if(lastSfx[k]&&now-lastSfx[k]<gap)return;
  if(SND_LOW[k]&&voices>16)return;lastSfx[k]=now;
  try{voices++;AUD.lv=SND_LVL[k]||1;f(AUD,AC.currentTime+.005,v||arr(.93,1.07));}catch(e){}AUD.lv=1;
  setTimeout(()=>{voices=Math.max(0,voices-1);},k==='boom'||k==='night'||k==='dawn'?1500:350);
}
// night ambience: a low wind and distant rumble under the fight
let AMB=null;
function ambStart(){
  if(!AC||!AUD||AMB||(typeof M!=='undefined'&&M.mute))return;
  try{const c=AC,A=AUD,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain(),w=c.createBufferSource(),wf=c.createBiquadFilter(),wg=c.createGain();
    s.buffer=A.brown;s.loop=true;f.type='lowpass';f.frequency.value=210;g.gain.value=0;g.gain.linearRampToValueAtTime(.16,c.currentTime+2);s.connect(f);f.connect(g);g.connect(A.out);
    w.buffer=A.white;w.loop=true;wf.type='bandpass';wf.frequency.value=480;wf.Q.value=.6;wg.gain.value=0;wg.gain.linearRampToValueAtTime(.022,c.currentTime+3);w.connect(wf);wf.connect(wg);wg.connect(A.out);
    l.frequency.value=.11;lg.gain.value=160;l.connect(lg);lg.connect(wf.frequency);l.start();s.start();w.start();AMB={s,w,l,g,wg};}catch(e){AMB=null;}
}
function ambStop(){
  if(!AMB||!AC)return;const a=AMB;AMB=null;try{const t=AC.currentTime;a.g.gain.cancelScheduledValues(t);a.g.gain.setValueAtTime(a.g.gain.value,t);a.g.gain.linearRampToValueAtTime(0,t+1.2);a.wg.gain.cancelScheduledValues(t);a.wg.gain.setValueAtTime(a.wg.gain.value,t);a.wg.gain.linearRampToValueAtTime(0,t+1.2);
    setTimeout(()=>{try{a.s.stop();a.w.stop();a.l.stop();}catch(e){}},1400);}catch(e){}
}
