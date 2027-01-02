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
# music: a beat from music.py, with a drop at every new part ("music" in the video's meta.json, or the third argument)
sys.path.insert(0,str(Path(__file__).resolve().parent)); import music; from scipy.ndimage import uniform_filter1d
style=sys.argv[3] if len(sys.argv)>3 else (json.load(open(D/'meta.json')).get('music','groove') if (D/'meta.json').exists() else 'groove')
real=Path(__file__).resolve().parent/'music_files'/f'{style}.mp3'      # a real track (music_files/CREDITS.md) or a beat made in code
on=np.abs(voice)>.01; vr=np.sqrt(np.mean(voice[on]**2))
if real.exists():      # phone speakers play almost nothing below 300 Hz: thin out the bass and set the level by what a phone can play
    from scipy.signal import butter, sosfilt; from scipy.ndimage import uniform_filter1d
    band=butter(4,(350,7000),'bandpass',fs=SR,output='sos'); mus=music.from_file(real,end)[:N]; low=sosfilt(butter(2,300,'lowpass',fs=SR,output='sos'),mus); mus=mus-.7*low
    heard=lambda x:np.sqrt(np.mean(x**2)); mus=mus-.35*sosfilt(butter(2,(900,3500),'bandpass',fs=SR,output='sos'),mus)      # a little room where the words are
    for _ in range(2): g=np.sqrt(uniform_filter1d(sosfilt(band,mus)**2,5*SR)); g=uniform_filter1d(g,2*SR); mus=mus*np.clip(np.median(g)/(g+1e-9),.35,3)      # one steady level through the whole video
    mus=mus/heard(sosfilt(band,mus))*heard(sosfilt(band,voice)[on])
else: mus=music.soften(music.beat(style,end,c['secs']))[:N]*(vr/.1)
win=int(.5*SR); lev=uniform_filter1d(np.abs(voice),win); duck=1-(.2 if real.exists() else .35)*np.clip(lev/(lev.max()*.2+1e-9),0,1); duck=uniform_filter1d(duck,win)
MUS=.085 if real.exists() else .03   # a real track, as a phone plays it: 21 dB under the voice in a pause, 23 while someone speaks (28 could not be heard, 20 was still a little loud)
out=voice+fx*.8+mus*MUS*duck; sf.write(D/'mix.wav',np.stack([out,out],1),SR,subtype='FLOAT'); print('mixed',round(end),'s, unknown sounds:',miss)

if real.exists():      # proof of the balance, on a phone: music against the voice, every 20 seconds
    vb=heard(sosfilt(band,voice)[on]); m=sosfilt(band,mus*MUS*duck); q=[20*np.log10(heard(m[k:k+20*SR])/vb) for k in range(5*SR,N-25*SR,20*SR)]; print('music under the voice, dB:',' '.join(f'{z:.0f}' for z in q))
