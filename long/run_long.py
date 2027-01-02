"""Long YouTube videos.

  python long/run_long.py voice  <slug>     make the real voice once and save it in the video's folder (never paid twice)
  python long/run_long.py make   <slug>     picture + sound -> renders/<slug>.mp4 (2K)
  python long/run_long.py post   <slug>     put the video, its caption file and its thumbnail in Drive: YouTube / Full videos / <month>; AutoReel Hub uploads it to YouTube
  python long/run_long.py folders           create this month's Drive folders
  python long/run_long.py next              the video in long/queue.json that is approved, due today and not posted yet
"""
import json, os, re, subprocess, sys, time
from datetime import datetime, timedelta, timezone
from pathlib import Path
H = Path(__file__).resolve().parent; ROOT = H.parent; sys.path.insert(0, str(ROOT / 'pipeline'))
import run_episode as R
IST = timezone(timedelta(hours=5, minutes=30)); QUEUE, DONE = H / 'queue.json', ROOT / 'state' / 'long.json'
WHO = {'G': 'dost', 'H': 'watchman'}      # G = our stickman, H = Ghoda Bhai (voices in pipeline/voices.json)
load = lambda f, d: json.loads(f.read_text()) if f.exists() else d
month = lambda: datetime.now(IST).strftime('%Y-%m %B')


def voice(slug):
    import numpy as np, soundfile as sf
    D = H / 'videos' / slug
    if (D / 'voice.mp3').exists(): print('voice already made: no credits spent'); return
    L = json.loads((D / 'lines.json').read_text())
    ep = {'lines': [{'text': x['text'], 'tts': f"<{WHO[x['who']]}>{x['tts']}</>" if x['who'] in WHO else x['tts'], 'pause_after': .17 + float(x.get('pause', 0))} for x in L]}
    a, T = R.voice_elevenlabs(ep); SR = R.SR_V
    # protect the paid takes before anything else can go wrong
    sf.write(D / 'raw.wav', a, SR); R.sh('ffmpeg', '-v', 'error', '-y', '-i', D / 'raw.wav', '-b:a', '128k', D / 'voice_raw.mp3'); (D / 'raw_times.json').write_text(json.dumps(T))
    fit(slug, a, T)


def fit(slug, a, T):
    """A lively pace: speed the whole voice up a little ("speed" in meta.json) and keep the pauses short. Never stretched to reach a length."""
    import numpy as np, soundfile as sf
    D = H / 'videos' / slug; SR = R.SR_V; L = json.loads((D / 'lines.json').read_text()); k = float(load(D / 'meta.json', {}).get('speed', 1.12))
    a = R._tempo(a, k); T = [[(s / k + .25, e / k + .25) for s, e in w] for w in T]
    sf.write(D / 'f.wav', np.concatenate([np.zeros(int(.25 * SR), np.float32), a]), SR)
    R.sh('ffmpeg', '-v', 'error', '-y', '-i', D / 'f.wav', '-af', 'highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=5:release=90,equalizer=f=3200:t=q:w=1:g=2', '-ar', '48000', '-ac', '1', '-b:a', '160k', D / 'voice.mp3')
    words, lines = R.map_words({'lines': L}, T); end = round(R.duration(D / 'voice.mp3') + .6, 3)
    (D / 'timing.json').write_text(json.dumps(dict(words=words, lines=lines, end=end))); print('length %d:%02d' % divmod(int(end), 60))


def refit(slug):
    import soundfile as sf
    D = H / 'videos' / slug; R.sh('ffmpeg', '-v', 'error', '-y', '-i', D / 'voice_raw.mp3', '-ac', '1', '-ar', str(R.SR_V), D / 'raw.wav')
    a, _ = sf.read(D / 'raw.wav', dtype='float32'); fit(slug, a, json.loads((D / 'raw_times.json').read_text()))


def make(slug, k='1.3333', segs=4):
    D, B, v = H / 'videos' / slug, H / 'build' / 'videos' / slug, f'videos/{slug}'
    env = {**os.environ, 'NODE_PATH': str(ROOT / 'engine' / 'node_modules')}
    R.sh('ffmpeg', '-v', 'error', '-y', '-i', D / 'voice.mp3', '-ar', '48000', '-ac', '1', D / 'voice.wav')
    R.sh(sys.executable, H / 'build.py', v, 'web'); r = R.sh('node', H / 'render.js', B, 'check', env=env); print(r)
    if 'CHECK OK' not in r: raise SystemExit('the page check failed: not posting')
    R.sh('node', H / 'render.js', B, 'cues', env=env); R.level_voice(D / 'voice.wav')
    R.sh(sys.executable, H / 'mix.py', D, B); R.master(D / 'mix.wav', D / 'final.wav'); t = time.time()
    ps = [subprocess.Popen(['node', str(H / 'render.js'), str(B), 'seg', str(i), str(segs), k], env=env) for i in range(segs)]
    if any(p.wait() for p in ps): raise SystemExit('rendering failed')
    print(f'rendered in {time.time() - t:.0f}s'); (B / 'l.txt').write_text(''.join(f"file 'seg{i}.mp4'\n" for i in range(segs)))
    (ROOT / 'renders').mkdir(exist_ok=True); out = ROOT / 'renders' / f'{slug}.mp4'
    R.sh('ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-i', B / 'l.txt', '-i', D / 'final.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', out)
    d, end = R.duration(out), json.loads((D / 'timing.json').read_text())['end']; print(f'{out.name}: {d:.1f}s, {out.stat().st_size / 1e6:.0f} MB')
    if abs(d - end) > 1: raise SystemExit('the length does not match the timeline')
    if d < 120: raise SystemExit('far too short: not posting')


def post(slug):
    from upload_drive import upload_set
    st = load(DONE, {'log': []})
    if any(x['slug'] == slug for x in st['log']): print('already posted'); return
    m = json.loads((H / 'videos' / slug / 'meta.json').read_text())
    # AutoReel Hub matches files by name: title.mp4, title.json (words) and title.jpg (thumbnail)
    link = upload_set(['YouTube', 'Full videos', month()], ROOT / 'renders' / f'{slug}.mp4', m, H / 'videos' / slug / 'thumb.jpg')
    st['log'].append({'slug': slug, 'title': m['title'], 'at': datetime.now(IST).strftime('%Y-%m-%d %H:%M IST'), 'drive': link})
    DONE.parent.mkdir(exist_ok=True); DONE.write_text(json.dumps(st, indent=1, ensure_ascii=False) + '\n'); print('in Drive:', link)


def nxt():
    done, today = {x['slug'] for x in load(DONE, {'log': []})['log']}, datetime.now(IST).strftime('%Y-%m-%d')
    for q in load(QUEUE, []):
        if q.get('approved') is True and q['slug'] not in done and q['date'] <= today: return q['slug']
    return ''


if __name__ == '__main__':
    c = sys.argv[1]
    if c == 'next': print(nxt())
    elif c == 'folders':
        from upload_drive import ensure
        for p in (['Instagram', month()], ['YouTube', 'Shorts', month()], ['YouTube', 'Full videos', month()]): print(' / '.join(p), ensure(p))
    else: dict(voice=voice, refit=refit, make=make, post=post)[c](sys.argv[2])
