import os,re
SRC=os.path.dirname(os.path.abspath(__file__))
MODS=['core','data','art','scene','townmap','day','night','main']
game='\n'.join(open(os.path.join(SRC,'js',m+'.js')).read() for m in MODS)
open(os.path.join(SRC,'game.js'),'w').write(game)   # concatenated copy (generated; used by tools/tests)
t=open(os.path.join(SRC,'template.html')).read().replace('{{GAME}}',game)
ver=re.search(r"const VERSION='([^']+)'",game).group(1)
sw=os.path.join(SRC,'..','sw.js');s=open(sw).read()
s=re.sub(r"const CACHE='[^']*'","const CACHE='deadhours-v"+ver+"'",s,count=1);open(sw,'w').write(s)
open(os.path.join(SRC,'..','index.html'),'w').write(t)
print('version',ver,'built',len(t),'bytes')
