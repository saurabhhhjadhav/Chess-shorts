"""Put a long video's data and the engine files into build/<name>."""
import json, sys, shutil, numpy as np, soundfile as sf
from pathlib import Path
H=Path(__file__).resolve().parent; n=sys.argv[1]; D=H/n; B=H/'build'/n; B.mkdir(parents=True,exist_ok=True); W=H.parent/'engine'/'web'
for f in (H/(sys.argv[2] if len(sys.argv)>2 else 'web')).iterdir(): shutil.copy(f,B)
for f in ('pieces.js','chess.js'): shutil.copy(W/f,B)
shutil.copytree(W/'fonts',B/'fonts',dirs_exist_ok=True)
(B/'lib.js').write_text((W/'lib.js').read_text().replace('W = 1080, H = 1920','W = 1920, H = 1080'))
t=json.load(open(D/'timing.json')); L=json.load(open(D/'lines.json')); a,sr=sf.read(D/'voice.wav'); h=sr//30; m=len(a)//h
e=np.sqrt((a[:m*h].reshape(m,h)**2).mean(1)); e=np.clip(e/np.percentile(e,93),0,1)
nm=next((e['name'] for x in L for e in x['scene'].get('ev',[]) if 'name' in e),'')
(B/'data.js').write_text('const ENGINE_NAME='+json.dumps(nm)+',EP='+json.dumps(L,ensure_ascii=False)+',WORDS='+json.dumps(t['words'])+',LINES='+json.dumps(t['lines'])+f",END={t['end']},VOICE_ENV="+json.dumps([round(float(x),2) for x in e])+';')
