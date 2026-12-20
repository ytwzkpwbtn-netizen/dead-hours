# Offline-renders every sound in Chrome and prints level / length / spectrum so the mix can be checked without ears.
# python3 tests/sound.py [preview.wav]   (needs playwright + google-chrome)
import sys,os,json,base64
from playwright.sync_api import sync_playwright
url='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..','index.html'))
JS="""async()=>{
 const sr=44100,names=Object.keys(__dh.SND),out={};
 const fft=(re,im)=>{const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}}
   for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let k=0;k<len/2;k++){const ur=re[i+k],ui=im[i+k],vr=re[i+k+len/2]*cr-im[i+k+len/2]*ci,vi=re[i+k+len/2]*ci+im[i+k+len/2]*cr;re[i+k]=ur+vr;im[i+k]=ui+vi;re[i+k+len/2]=ur-vr;im[i+k+len/2]=ui-vi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t;}}}};
 for(const k of names){const oc=new OfflineAudioContext(2,sr*3,sr),A=__dh.audBuild(oc,oc.destination);A.lv=(__dh.SND_LVL[k]||1);__dh.SND[k](A,.05,1);const buf=await oc.startRendering(),d=buf.getChannelData(0);
  let peak=0,bad=0;for(let i=0;i<d.length;i++){const a=Math.abs(d[i]);if(!(a<10))bad++;if(a>peak)peak=a;}
  const w=Math.floor(sr*.01),env=[];for(let i=0;i+w<d.length;i+=w){let s=0;for(let j=0;j<w;j++)s+=d[i+j]*d[i+j];env.push(Math.sqrt(s/w));}
  const ep=Math.max(...env),on=env.findIndex(e=>e>ep*.1);let end=env.length-1;while(end>0&&env[end]<ep*.00316)end--;
  const n=4096,re=new Float64Array(n),im=new Float64Array(n),o0=Math.floor(sr*.05);for(let i=0;i<n;i++)re[i]=(d[o0+i]||0)*(.5-.5*Math.cos(2*Math.PI*i/n));fft(re,im);
  let sm=0,s0=0,lo=0,mid=0,hi=0,ah=0,at=0;const Aw=f=>{const f2=f*f,r=(12194*12194*f2*f2)/((f2+20.6*20.6)*Math.sqrt((f2+107.7*107.7)*(f2+737.9*737.9))*(f2+12194*12194));return r*r;};for(let i=1;i<n/2;i++){const m=re[i]*re[i]+im[i]*im[i],f=i*sr/n;sm+=m*f;s0+=m;const am=m*Aw(f);at+=am;if(f>1500)ah+=am;if(f<250)lo+=m;else if(f<2500)mid+=m;else hi+=m;}
  out[k]={peak:+peak.toFixed(2),db:+(20*Math.log10(peak||1e-9)).toFixed(1),len:+((end-on)*.01).toFixed(2),attack_ms:on*10,centroid:Math.round(sm/(s0||1)),lo:+(lo/(s0||1)).toFixed(2),mid:+(mid/(s0||1)).toFixed(2),hi:+(hi/(s0||1)).toFixed(2),bright:+(ah/(at||1)).toFixed(2),bad};}
 return out;}"""
WAV="""async()=>{
 const sr=44100,seq=[['pistol',0],['pistol',.5],['revolver',1.1],['smg',2.1],['smg',2.17],['smg',2.24],['smg',2.31],['shotgun',3],['rifle',4],['amr',5],['supp',6.2],['supp',6.35],['bow',7],['melee',8],['hit',8.9],['head',9.4],['kill',9.9],['bar',10.6],['bar',10.9],['splinter',11.4],['boom',12.2],['trap',14.2],['reload',15.2],['groan',16.2],['scream',18],['tap',19],['bad',19.5],['find',20.1],['door',21],['night',22.5],['dawn',26]];
 const oc=new OfflineAudioContext(2,sr*31,sr),A=__dh.audBuild(oc,oc.destination);for(const [k,t] of seq){A.lv=(__dh.SND_LVL[k]||1);__dh.SND[k](A,.1+t,1);}
 const buf=await oc.startRendering(),L=buf.getChannelData(0),R=buf.getChannelData(1),n=L.length,ab=new ArrayBuffer(44+n*4),v=new DataView(ab);
 const ws=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};ws(0,'RIFF');v.setUint32(4,36+n*4,true);ws(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,sr,true);v.setUint32(28,sr*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);ws(36,'data');v.setUint32(40,n*4,true);
 for(let i=0;i<n;i++){v.setInt16(44+i*4,Math.max(-1,Math.min(1,L[i]))*32767,true);v.setInt16(46+i*4,Math.max(-1,Math.min(1,R[i]))*32767,true);}
 let s='';const u=new Uint8Array(ab);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    pg=b.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(url);pg.wait_for_timeout(1000)
    r=pg.evaluate(JS)
    print('%-9s %6s %5s %6s %8s %5s %5s %5s | %s'%('sound','peak','dB','tail s','centroid','low','mid','high','heard as bright (A-weighted, >1.5k)'))
    for k,v in r.items():print('%-9s %6.2f %5.1f %6.2f %8d %5.2f %5.2f %5.2f | %.2f %s'%(k,v['peak'],v['db'],v['len'],v['centroid'],v['lo'],v['mid'],v['hi'],v['bright'],'NAN/CLIP!' if v['bad'] else ''))
    if len(sys.argv)>1:
        open(sys.argv[1],'wb').write(base64.b64decode(pg.evaluate(WAV)));print('wrote',sys.argv[1])
    print('errors:',errs);b.close()
