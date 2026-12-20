import os,re
SRC=os.path.dirname(os.path.abspath(__file__))
MODS=['core','audio','data','art','ui','glyphs','scene','townmap','world','extra','events','bench','day','prep','night','main']
game='\n'.join(open(os.path.join(SRC,'js',m+'.js')).read() for m in MODS)
open(os.path.join(SRC,'game.js'),'w').write(game)   # concatenated copy (generated; used by tools/tests)
import base64
FONTS=[('DH Stencil','black-ops-one'),('DH Type','special-elite'),('DH Marker','permanent-marker')]
css=''.join("@font-face{font-family:'%s';src:url(data:font/woff2;base64,%s) format('woff2');font-display:block}"%(n,base64.b64encode(open(os.path.join(SRC,'fonts',f+'.woff2'),'rb').read()).decode()) for n,f in FONTS)
t=open(os.path.join(SRC,'template.html')).read().replace('{{FONTS}}',css).replace('{{GAME}}',game)
ver=re.search(r"const VERSION='([^']+)'",game).group(1)
sw=os.path.join(SRC,'..','sw.js');s=open(sw).read()
s=re.sub(r"const CACHE='[^']*'","const CACHE='deadhours-v"+ver+"'",s,count=1);open(sw,'w').write(s)
open(os.path.join(SRC,'..','index.html'),'w').write(t)
print('version',ver,'built',len(t),'bytes')
