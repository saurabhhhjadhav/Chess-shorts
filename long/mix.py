"""voice.wav + cues.json -> mix.wav: our sounds (all made in code) and a soft music bed that changes with every secret."""
import sys, json, numpy as np, soundfile as sf
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'pipeline'))
import mix as M
SR=M.SR; env=M.env; T=lambda d:np.arange(int(d*SR))/SR; r=np.random.default_rng(7); sin=lambda f,t:np.sin(2*np.pi*f*t)
def put(n,parts):
    o=np.zeros(int(n*SR))
    for at,x in parts: i=int(at*SR); o[i:i+len(x)]+=x[:max(0,len(o)-i)]
    return o
def note(f,d=.5,a=.004): t=T(d); return (sin(f,t)+.35*sin(2*f,t)+.15*sin(3*f,t))*env(len(t),a,d*.35)
def boing(): t=T(.55); f=190+260*t/.55+46*np.sin(2*np.pi*13*t)*np.exp(-t*3); return np.sin(2*np.pi*np.cumsum(f)/SR)*env(len(t),.005,.22)
def tada(): return put(1.5,[(0,note(523,.25)*.5),(.13,note(523,.2)*.5)]+[(.27,note(f,1.2)*.36) for f in (523,659,784,1046)])
def drum(): return put(.9,[(0,M.thud()*.8),(.16,M.thud()*.8),(.32,M.boom()*.7)])
def horn(): t=T(.38); return np.sign(sin(392,t))*.16*np.minimum(1,np.minimum(t/.02,(.38-t)/.05))+np.sign(sin(494,t))*.12*np.minimum(1,np.minimum(t/.02,(.38-t)/.05))
def clang(): t=T(1.1); return sum(sin(f,t)*np.exp(-t*k) for f,k in ((311,4),(742,5),(1273,7),(1931,9)))*.3+put(1.1,[(0,M.thud()*.6)])
def sad(): return put(1.5,[(i*.27,note(f,.5)*.5) for i,f in enumerate((392,370,349,311))])
def scribble(): return put(1,[(i*.11,np.convolve(r.standard_normal(int(.07*SR)),np.ones(6)/6,'same')*np.hanning(int(.07*SR))*.6) for i in range(8)])
def crunch(): return put(.6,[(x,r.standard_normal(int(.05*SR))*np.exp(-T(.05)*90)[:int(.05*SR)]*.5) for x in (0,.05,.17,.22,.34)])
def pour(): n=int(1.3*SR); x=np.convolve(r.standard_normal(n),np.ones(14)/14,'same'); t=np.arange(n)/SR; return x*np.sin(np.pi*t/1.3)*(1+.5*sin(11,t))
def train(): return put(3.2,[(i*.8+j,M.thud()*.5) for i in range(4) for j in (0,.14)]+[(0,np.convolve(r.standard_normal(int(3.2*SR)),np.ones(60)/60,'same')*.8*np.hanning(int(3.2*SR)))])
S={**M.SOUNDS,**dict(boing=boing,tada=tada,drum=drum,horn=horn,clang=clang,sad=sad,scribble=scribble,crunch=crunch,pour=pour,train=train)}
D,B=Path(sys.argv[1]),Path(sys.argv[2]); c=json.load(open(B/'cues.json')); end=c['duration']; N=int(end*SR)
v,_=sf.read(D/'voice.wav'); voice=np.zeros(N); voice[:min(N,len(v))]=v[:N]; fx=np.zeros(N); miss=set()
for n,t,g in c['cues']:
    if n not in S: miss.add(n); continue
    x=S[n](); i=int(max(0,t)*SR); j=min(N,i+len(x)); fx[i:j]+=g*x[:j-i]
# music: a new key, speed and pattern for every part
mus=np.zeros(N); cuts=[0]+c['secs']+[end]; keys=[0,2,5,-3,-1,-5,3,-4]; bpm=[104,100,96,108,112,90,110,92]; pats=[[0,2,1,2],[0,1,2,1],[0,2,2,1],[2,1,0,1],[0,0,2,1],[0,1,2,3],[0,2,1,3],[0,1,2,1]]
PR=[[[0,4,7],[-5,-1,2],[-3,0,4],[-7,-3,0]],[[0,3,7],[-4,0,3],[-9,-5,-2],[-2,2,5]]]
for k,(a,b) in enumerate(zip(cuts,cuts[1:])):
    pr=PR[1 if k in (5,7) else 0]; bt=60/bpm[k%8]/2; t=a; i=0
    while t<b-.1:
        ch=pr[(i//8)%4]; p=pats[k%8][i%4]; f=261.6*2**((keys[k%8]+ch[p%3]+(12 if p==3 else 0))/12); x=note(f,.5)*.6; q=int(t*SR); z=min(N,q+len(x)); mus[q:z]+=x[:z-q]
        if i%8==0: x=note(f/4*(1 if p==0 else 1),.9,.02)*.8; z=min(N,q+len(x)); mus[q:z]+=x[:z-q]
        t+=bt; i+=1
win=int(.15*SR); lev=np.convolve(np.abs(voice),np.ones(win)/win,'same'); duck=1-.7*np.clip(lev/(lev.max()*.2+1e-9),0,1)
out=voice+fx*.8+mus*.045*duck; sf.write(D/'mix.wav',np.stack([out,out],1),SR,subtype='FLOAT'); print('mixed',round(end),'s, unknown sounds:',miss)
