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
CREDIT = {'groove': 'Music: "Groove Grove" Kevin MacLeod (incompetech.com), licensed under Creative Commons BY 4.0: http://creativecommons.org/licenses/by/4.0/'}      # music that must be credited in the description
load = lambda f, d: json.loads(f.read_text()) if f.exists() else d
month = lambda: datetime.now(IST).strftime('%B')      # January, February, March ...


def voice(slug):
    import numpy as np, soundfile as sf
    D = H / 'videos' / slug
    if (D / 'FREE_VOICE').exists(): (D / 'FREE_VOICE').unlink(); (D / 'voice.mp3').unlink(missing_ok=True)
    if (D / 'voice.mp3').exists(): print('voice already made: no credits spent'); return
    L = json.loads((D / 'lines.json').read_text())
    ep = {'lines': [{'text': x['text'], 'tts': f"<{WHO[x['who']]}>{x['tts']}</>" if x['who'] in WHO else x['tts'], 'pause_after': .17 + float(x.get('pause', 0))} for x in L]}
    a, T = R.voice_elevenlabs(ep); SR = R.SR_V
    # protect the paid takes before anything else can go wrong
    sf.write(D / 'raw.wav', a, SR); R.sh('ffmpeg', '-v', 'error', '-y', '-i', D / 'raw.wav', '-b:a', '128k', D / 'voice_raw.mp3'); (D / 'raw_times.json').write_text(json.dumps(T))
    fit(slug, a, T)


def preview(slug):
    """The free voice (Kokoro), cut and timed exactly like the real one, to review a video before any credits are used. Word times are estimated.
    The result carries a marker file, FREE_VOICE: delete voice.mp3 before making the real voice."""
    import numpy as np
    from kokoro_onnx import Kokoro
    D = H / 'videos' / slug; SR = R.SR_V; L = json.loads((D / 'lines.json').read_text()); M = Path(os.environ.get('KOKORO_DIR', R.CACHE)); k = Kokoro(str(M / 'kokoro-v1.0.onnx'), str(M / 'voices-v1.0.bin'))
    parts, T, t = [], [], 0.
    for x in L:
        # sentence by sentence, so the words land where they are said
        A, B = [[z for z in re.split(r'(?<=[.?!\u0964])\s+', x[f].strip()) if re.search(r'\w', z)] for f in ('text', 'tts')]
        if len(A) != len(B): A, B = [x['text']], [x['tts']]
        w, c, bits = [], 0., []
        for a_, b_ in zip(A, B):
            s, sr = k.create(R.spoken(b_)[0], voice='hm_omega', speed=1.22, lang='hi'); s = np.interp(np.arange(int(len(s) * SR / sr)) * sr / SR, np.arange(len(s)), s).astype(np.float32)
            q = np.where(np.abs(s) > .01)[0]; s = s[max(0, q[0] - 700):q[-1] + 1800]; d = len(s) / SR; rw = [z for z in a_.split() if re.search(r'\w', z)]; n = [len(z) + 1 + (1.5 if z.endswith(',') else 0) for z in rw]; u = 0.
            for v in n: w.append((t + c + u, t + c + u + d * v / sum(n) * .95)); u += d * v / sum(n)
            bits += [s, np.zeros(int(.2 * SR), np.float32)]; c += d + int(.2 * SR) / SR
        s = np.concatenate(bits[:-1]); d = len(s) / SR
        T.append(w); parts += [s, np.zeros(int(.4 * SR), np.float32)]; t += d + int(.4 * SR) / SR
    (D / 'FREE_VOICE').write_text('preview voice, not the real one\n'); fit(slug, np.concatenate(parts), T)


def fit(slug, a, T):
    """The paid takes -> one even, lively voice. Every line gets the same loudness, silences are cut short ("pause" in the script
    decides how short), and the whole voice is sped up a little. meta.json: "speed"; "swap" {"15": 24} says line 15's last word
    with the calmer take of the same word from line 24."""
    import numpy as np, soundfile as sf
    D = H / 'videos' / slug; SR = R.SR_V; L = json.loads((D / 'lines.json').read_text()); M = load(D / 'meta.json', {}); k = float(M.get('speed', 1.09))
    rms = lambda x: float(np.sqrt(np.mean(x[np.abs(x) > .01] ** 2))) if np.any(np.abs(x) > .01) else 1e-3
    def cut(i, w0=0):      # sound of line i from word w0, without the silence around it
        w = T[i][w0:]; s, e = max(0, w[0][0] - .05), w[-1][1] + .1; x = a[int(s * SR):int(e * SR)].copy(); q = np.where(np.abs(x) > .012)[0]
        if len(q): x = x[:q[-1] + int(.06 * SR)]
        n = int(.02 * SR); x[-n:] *= np.linspace(1, 0, n); x[:n // 4] *= np.linspace(0, 1, n // 4); return x, [(p - s, min(q_ - s, len(x) / SR)) for p, q_ in w]
    segs = []
    for i in range(len(T)):
        x, w = cut(i); j = M.get('swap', {}).get(str(i))
        if j is not None:
            c = int((w[-2][1] + .06) * SR); y, wy = cut(j, -1); y *= rms(a[int(T[j][-4][0] * SR):int(T[j][-2][1] * SR)]) ** -1 * rms(x[int(w[-4][0] * SR):c]) if len(w) > 4 else 1
            y *= 1.6; gap = .1; x = np.concatenate([x[:c], np.zeros(int(gap * SR), np.float32), y]); w = w[:-1] + [(c / SR + gap + wy[0][0], c / SR + gap + wy[0][1])]
        x, f = R.squeeze(x, .42, .28); w = [(f(p), f(q)) for p, q in w]; segs.append([x, w])
    want = float(np.median([rms(x) for x, _ in segs])); parts, out, t = [np.zeros(int(.2 * SR), np.float32)], [], .2
    for i, (x, w) in enumerate(segs):
        x = x * np.clip(want / rms(x), .3, 3.2); x = R._tempo(x.astype(np.float32), k); p = float(L[i].get('pause', 0))
        out.append([(s / k + t, e / k + t) for s, e in w]); gap = p + .6 if p >= 4 else 1.0 if i == len(segs) - 1 else .26 + min(.3, .4 * p)
        parts += [x, np.zeros(int(gap * SR), np.float32)]; t += (len(x) + int(gap * SR)) / SR
    v = np.concatenate(parts); sf.write(D / 'f.wav', v * (.12 / want), SR)
    R.sh('ffmpeg', '-v', 'error', '-y', '-i', D / 'f.wav', '-af', 'highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=4:release=90,equalizer=f=3200:t=q:w=1:g=2', '-ar', '48000', '-ac', '1', '-b:a', '160k', D / 'voice.mp3')
    words, lines = R.map_words({'lines': L}, out); end = round(R.duration(D / 'voice.mp3') + .6, 3)
    (D / 'timing.json').write_text(json.dumps(dict(words=words, lines=lines, end=end))); print('length %d:%02d' % divmod(int(end), 60))


def refit(slug):
    import soundfile as sf
    D = H / 'videos' / slug; R.sh('ffmpeg', '-v', 'error', '-y', '-i', D / 'voice_raw.mp3', '-ac', '1', '-ar', str(R.SR_V), D / 'raw.wav')
    a, _ = sf.read(D / 'raw.wav', dtype='float32'); fit(slug, a, json.loads((D / 'raw_times.json').read_text()))


def make(slug, k='1.33334', segs=4):
    D, B, v = H / 'videos' / slug, H / 'build' / 'videos' / slug, f'videos/{slug}'
    if os.environ.get('GITHUB_REPOSITORY'):      # a video already finished by hand waits on the "media" branch: use it as it is
        import requests
        r = requests.get(f"https://raw.githubusercontent.com/{os.environ['GITHUB_REPOSITORY']}/media/{slug}.mp4", timeout=300)
        if r.ok:
            (ROOT / 'renders').mkdir(exist_ok=True); out = ROOT / 'renders' / f'{slug}.mp4'; out.write_bytes(r.content); d = R.duration(out); print(f'finished video from the media branch: {d:.1f}s')
            if abs(d - json.loads((D / 'timing.json').read_text())['end']) > 1: raise SystemExit('that file does not match this version of the video')
            return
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
    c = CREDIT.get(m.get('music', 'groove'))
    if c and c not in m['description']: m['description'] = m['description'].rstrip() + '\n\n' + c      # the licence asks for this line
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
        from upload_drive import ensure, rename_child
        now = datetime.now(IST); names = [datetime(now.year, (now.month - 1 + k) % 12 + 1, 1).strftime('%B') for k in range(3)]   # this month and the next two
        for p in (['Instagram'], ['YouTube', 'Shorts'], ['YouTube', 'Full videos']):
            rename_child(p, now.strftime('%Y-%m %B'), names[0])      # the first folders were called "2027-01 January"
            for n in names: print(' / '.join(p + [n]), ensure(p + [n]))
        if sys.argv[2:]:      # folders <slug>: also give a video already in Drive its full title as the file name
            from upload_drive import rename_files
            rename_files(['YouTube', 'Full videos', names[0]], '1500 Rating - 10 Galtiyan', json.loads((H / 'videos' / sys.argv[2] / 'meta.json').read_text())['title'])
    else: dict(voice=voice, preview=preview, refit=refit, make=make, post=post)[c](sys.argv[2])
