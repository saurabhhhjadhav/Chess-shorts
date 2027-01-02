"""Make (and optionally publish) one chess short.

  python pipeline/run_episode.py                     next episode from state/progress.json, voice auto, upload to Drive
  python pipeline/run_episode.py --ep 3              a specific episode
  python pipeline/run_episode.py --voice free        free Kokoro Hindi voice (no ElevenLabs credits)
  python pipeline/run_episode.py --voice elevenlabs  ElevenLabs with exact word timings (needs the secrets)
  python pipeline/run_episode.py --audio my.mp3      your own recorded voice (word times estimated)
  python pipeline/run_episode.py --no-upload         render only (renders/ep-XXX.mp4)

Voice "auto" (the default) uses ElevenLabs when ELEVENLABS_API_KEY is set, otherwise the free voice.
Env (GitHub secrets): ELEVENLABS_API_KEY · ELEVENLABS_VOICE_ID · ELEVENLABS_MODEL (default eleven_multilingual_v2)
                      GOOGLE_CLIENT_ID · GOOGLE_CLIENT_SECRET · GOOGLE_REFRESH_TOKEN (Drive upload, see README)
"""
import argparse, base64, json, os, re, shutil, subprocess, sys, time, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENGINE, BUILD, RENDERS, STATE = ROOT / 'engine', ROOT / 'build', ROOT / 'renders', ROOT / 'state' / 'progress.json'
CACHE = Path(os.environ.get('CHESS_SHORTS_CACHE', Path.home() / '.cache' / 'chess-shorts'))
OUTRO = 0.3      # seconds after the last word: no dead air, the reel loops straight away
SR_V = 44100
norm = lambda w: re.sub(r"[^a-z0-9]+", '', w.lower())


def log(*a): print('[run]', *a, flush=True)
def sh(*cmd, cwd=None, env=None):
    r = subprocess.run([str(c) for c in cmd], cwd=cwd, capture_output=True, text=True, env=env)
    out = (r.stdout or '') + (r.stderr or '')
    if r.returncode: raise SystemExit(f'FAILED: {" ".join(map(str, cmd))}\n{out[-3000:]}')
    return out
def duration(f): return float(sh('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f).strip())


# ---------- checks ----------
def validate(ep):
    assert ep.get('lines'), 'episode has no lines'
    for i, ln in enumerate(ep['lines']):
        for k in ('text', 'tts', 'scenes'):
            assert ln.get(k), f'line {i} is missing "{k}"'
        for who in re.findall(r'<(\w+)>', ln['tts']): assert who in VOICES, f'line {i}: no voice called "{who}" in pipeline/voices.json'
        assert '<' not in ''.join(t for _, t in parts_of(ln['tts'])), f'line {i}: a voice tag is not closed with </>'
    try:
        import chess
    except ImportError:
        log('python-chess not installed: skipping the move check'); return
    b = chess.Board()
    for i, u in enumerate(ep.get('moves', [])):
        m = chess.Move.from_uci(u)
        assert m in b.legal_moves, f'move {i + 1} ({u}) is not legal in {b.fen()}'
        b.push(m)
    for i, ln in enumerate(ep['lines']):
        for sc in ln['scenes']:
            if sc['type'] == 'board_pos':
                bb = chess.Board(sc['fen'])
                for u in sc.get('moves', []):
                    m = chess.Move.from_uci(u); pc = bb.piece_at(m.from_square); assert pc, f'line {i}: no piece on {u[:2]}'
                    if bb.turn != pc.color: bb.turn = pc.color; bb.ep_square = None
                    assert m in bb.legal_moves, f'line {i}: {u} is not legal in {bb.fen()}'
                    bb.push(m)
            if sc['type'] == 'board_move':
                if 'uci' in sc:
                    bb = chess.Board()
                    for u in ep['moves'][:sc.get('base', 0)] + sc.get('pre', []): bb.push_uci(u)
                    assert chess.Move.from_uci(sc['uci']) in bb.legal_moves, f'line {i}: side-line move {sc["uci"]} is not legal'
                else:
                    assert 0 <= sc['ply'] < len(ep['moves']), f'line {i}: board_move ply {sc["ply"]} is outside the moves list'


# ---------- pronunciation ----------
_LET = dict(a='ए', b='बी', c='सी', d='डी', e='ई', f='एफ', g='जी', h='एच')
_NUM = {'1': 'वन', '2': 'टू', '3': 'थ्री', '4': 'फोर', '5': 'फाइव', '6': 'सिक्स', '7': 'सेवन', '8': 'एट'}
_nfc = lambda t: unicodedata.normalize('NFC', t)
SAY = {_nfc(k).lower(): _nfc(v) for k, v in json.loads((ROOT / 'pipeline' / 'pronounce.json').read_text()).items() if not k.startswith('_')}


def spoken(text):
    """Script text -> what the voice reads: squares in Hindi letters (e4 -> ई फोर) and the words in pronounce.json.
    Also returns how many spoken words each written word became, so the timing still matches the script."""
    out, counts = [], []
    for tok in _nfc(text).split():
        m = re.match(r'^([^\w]*)(.*?)([^\w\u093c-\u094d\u0900-\u0903]*)$', tok, re.S); pre, core, post = m.groups()
        if re.fullmatch(r'[a-hA-H][1-8]', core): core = _LET[core[0].lower()] + ' ' + _NUM[core[1]]
        else: core = SAY.get(core.lower(), core)
        if not core.startswith('फ\u093cॉलो'): core = core.replace('फ\u093c', 'फ')   # the voice misreads फ़ (फ़्री, फ़ुल -> "fal"); फ़ॉलो is fine
        core = core.replace('ख\u093c', 'ख')   # ख़तम, ख़ाली: everyone writes and says them with a plain ख
        new = pre + core + post; out.append(new); counts.append(len(new.split()))
    return ' '.join(out), counts


def regroup(words, counts):
    if len(words) != sum(counts): return words
    out, i = [], 0
    for c in counts: out.append((words[i][0], words[i + c - 1][1])); i += c
    return out


# ---------- voices ----------
def _decode(mp3_bytes):
    import numpy as np
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'pipe:0', '-ac', '1', '-ar', str(SR_V), '-f', 'f32le', 'pipe:1'], input=mp3_bytes, capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).copy()


def _tts_line(text, prev, nxt, key, voice, model, vs):
    import requests
    body = {'text': text, 'model_id': model, 'voice_settings': vs}
    if prev: body['previous_text'] = prev
    if nxt: body['next_text'] = nxt
    for attempt in range(3):
        r = requests.post(f'https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128',
                          headers={'xi-api-key': key, 'Content-Type': 'application/json'}, json=body, timeout=120)
        if r.ok: break
        log(f'ElevenLabs error {r.status_code}: {r.text[:300]}')
        if r.status_code in (400, 401, 402, 403, 404, 422): raise SystemExit(f'ElevenLabs refused the request ({r.status_code}); fix the key, voice or plan, then re-run')
        time.sleep(5 * (attempt + 1))
    else: raise SystemExit('ElevenLabs failed 3 times')
    j = r.json(); audio = _decode(base64.b64decode(j['audio_base64']))
    al = j['alignment']; cs, ce, ch = al['character_start_times_seconds'], al['character_end_times_seconds'], al['characters']
    words, cur = [], None
    for i, c in enumerate(ch):
        if c.strip():
            if cur is None: cur = [cs[i], ce[i]]
            else: cur[1] = ce[i]
        elif cur is not None: words.append(tuple(cur)); cur = None
    if cur is not None: words.append(tuple(cur))
    return audio, words


def squeeze(audio, max_gap=0.5, keep=0.35, thresh=0.012):
    """Shorten every silence longer than max_gap seconds to `keep` seconds (no dead air inside a line).
    Returns the new audio and a function that maps an old time (s) to the new time."""
    import numpy as np
    hop = int(0.01 * SR_V); n = len(audio) // hop
    if n < 3: return audio, (lambda t: t)
    rms = np.sqrt(np.mean(audio[:n * hop].reshape(n, hop) ** 2, axis=1)); quiet = rms < thresh
    cuts, i = [], 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]: j += 1
            if (j - i) * hop / SR_V > max_gap: cuts.append((i * hop + int(keep / 2 * SR_V), j * hop - int(keep / 2 * SR_V)))
            i = j
        else: i += 1
    if not cuts: return audio, (lambda t: t)
    keep_parts, last = [], 0
    for a, b in cuts: keep_parts.append(audio[last:a]); last = b
    keep_parts.append(audio[last:]); out = np.concatenate(keep_parts)
    cuts_s = [(a / SR_V, b / SR_V) for a, b in cuts]
    def tmap(t):
        d = 0.0
        for a, b in cuts_s:
            if t >= b: d += b - a
            elif t > a: d += t - a
        return t - d
    return out, tmap


def close_gaps(audio, tokens, words, most=0.15, keep=0.07, thresh=0.012):
    """Inside a phrase a Hindi speaker runs the words together. Shorten a silence between two words when there is no
    punctuation between them ("sharma | jaaye"). Only silence is removed, never sound."""
    import numpy as np
    if len(tokens) != len(words): return audio, words, []
    hop = int(.01 * SR_V); cuts, done = [], []
    for i in range(len(words) - 1):
        if re.search(r'[.?!।,:;…]["\'”]*$', tokens[i]): continue
        x, y = int((words[i][0] + words[i][1]) / 2 * SR_V), int((words[i + 1][0] + words[i + 1][1]) / 2 * SR_V)
        q = [float(np.sqrt(np.mean(audio[k:k + hop] ** 2))) < thresh for k in range(x, max(x, y - hop), hop)]; best, run = (0, 0), 0
        for j, v in enumerate(q + [False]):
            if v: run += 1; continue
            if run > best[1]: best = (j - run, run)
            run = 0
        if best[1] * .01 > most: s = x + best[0] * hop; e = s + best[1] * hop; cuts.append((s + int(keep / 2 * SR_V), e - int(keep / 2 * SR_V))); done.append((tokens[i] + ' | ' + tokens[i + 1], round(best[1] * .01, 2)))
    if not cuts: return audio, words, []
    parts, last = [], 0
    for s, e in cuts: parts.append(audio[last:s]); last = e
    parts.append(audio[last:]); cs = [(s / SR_V, e / SR_V) for s, e in cuts]
    f = lambda t: t - sum(min(max(t - s, 0), e - s) for s, e in cs)
    return np.concatenate(parts), [(f(s), f(e)) for s, e in words], done


def _trim(audio, words):
    """Trim silence at both ends of a line and shift the word times to match."""
    if not words: return audio, words
    a = max(0, int((words[0][0] - .03) * SR_V)); b = min(len(audio), int((words[-1][1] + .08) * SR_V))
    return audio[a:b], [(s - a / SR_V, e - a / SR_V) for s, e in words]


def phrases(tokens):
    """Index ranges of the phrases in a line: split after . ? ! । , : ; …"""
    out, a = [], 0
    for i, t in enumerate(tokens):
        if re.search(r'[.?!।,:;…]["\'”]*$', t) or i == len(tokens) - 1: out.append((a, i + 1)); a = i + 1
    return out


def heard(text, counts):
    """The spoken text grouped back to one string per written word ("e4" -> "ई फ़ोर"), so its length is what is really said."""
    p, out, i = text.split(), [], 0
    for c in counts: out.append(' '.join(p[i:i + c])); i += c
    return out


def phrase_rate(tokens, words):
    n = sum(1 for t in tokens for c in t if c.isalnum() or '\u0900' <= c <= '\u0963')
    return n / max(.05, words[-1][1] - words[0][0])


def _tempo(a, k):
    import numpy as np
    r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR_V), '-ac', '1', '-i', 'pipe:0', '-af', f'atempo={k:.4f}', '-f', 'f32le', 'pipe:1'],
                       input=a.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).copy()


def even_pace(audio, tokens, words, target, most=1.12):
    """Speed up only the phrases (3+ words) that are clearly slower than the episode's usual pace, never past that pace."""
    import numpy as np
    if len(tokens) != len(words): return audio, words, []
    ph = phrases(tokens); cuts = [0] + [int((words[b - 1][1] + words[b][0]) / 2 * SR_V) for _, b in ph[:-1]] + [len(audio)]
    parts, new, t, done = [], [], 0.0, []
    for (a, b), x, y in zip(ph, cuts, cuts[1:]):
        k = min(most, target / phrase_rate(tokens[a:b], words[a:b])) if b - a >= 3 else 1
        seg = audio[x:y]
        if k > 1.1: seg = _tempo(seg, k); done.append((' '.join(tokens[a:b]), round(k, 2)))
        else: k = 1
        new += [(t + (s - x / SR_V) / k, t + (e - x / SR_V) / k) for s, e in words[a:b]]
        parts.append(seg); t += len(seg) / SR_V
    return np.concatenate(parts), new, done


VOICES = {k: v for k, v in json.loads((ROOT / 'pipeline' / 'voices.json').read_text()).items() if not k.startswith('_')}


def parts_of(tts):
    """'... <watchman>"..."</> ...' -> [(None, narrator text), ('watchman', his words), ...]"""
    out, last = [], 0
    for m in re.finditer(r'<(\w+)>(.*?)</>', tts): out += [(None, tts[last:m.start()]), (m[1], m[2])]; last = m.end()
    return [(w, re.sub(r'\s+', ' ', t).strip()) for w, t in out + [(None, tts[last:])] if t.strip()]


def match_level(a, ref):
    import numpy as np
    r = lambda x: float(np.sqrt(np.mean(x[np.abs(x) > .01] ** 2))) if np.any(np.abs(x) > .01) else 0
    return a * min(3.0, r(ref) / r(a)) if r(a) and r(ref) else a


SHOUTY = re.compile(r'चेक|मेट|ज़ीरो|एक[,।?] |दो[,।?] |तीन[,।?]')


def soft_text(t):
    """A word alone in its own sentence, or with "!", is what the voice shouts ("... d8 पे। चेकमेट।"). Say it in one breath instead."""
    t = t.replace('!', '।'); return re.sub(r'।(\s+(?:चेकमेट|चेक|मेट)(?=[।\s]))', r',\1', t)


def calm(raw, mine, most_db=1.5):
    """No shouting: every line gets the same loudness, then any word still louder than its own line is turned down to most_db above it."""
    import numpy as np
    hop = int(.01 * SR_V); db = lambda x: 20 * np.log10(max(float(x), 1e-5)); out = list(raw)
    rms = lambda x: float(np.sqrt(np.mean(x[np.abs(x) > .01] ** 2))) if np.any(np.abs(x) > .01) else 1e-3
    def word_db(x, w):
        r = []
        for s, e in w:
            y = x[max(0, int(s * SR_V)):int(e * SR_V)]; n = 5 * hop
            r.append(db(max([np.sqrt(np.mean(y[k:k + n] ** 2)) for k in range(0, max(1, len(y) - n), hop)] or [1e-5])) if len(y) else -99)
        return np.array(r)
    want = float(np.median([rms(raw[n][0]) for n in mine])); before, after = [], []
    for n in mine:
        x, w = raw[n]; x = x.copy(); d = word_db(x, w); before += list(d)
        for _ in range(2):      # words first: one shouted word must not make the rest of its line quiet
            d = word_db(x, w); mid = float(np.median(d)); g = np.ones(len(x), np.float32)
            for (s, e), v in zip(w, d):
                if v > mid + most_db: a, b = max(0, int((s - .03) * SR_V)), min(len(x), int((e + .05) * SR_V)); g[a:b] = np.minimum(g[a:b], 10 ** ((mid + most_db - v) / 20))
            k = int(.05 * SR_V); x = x * np.convolve(np.pad(g, k, mode='edge'), np.ones(k) / k, 'same')[k:-k][:len(x)]
        x = (x * np.clip(want / rms(x), .35, 2.8)).astype(np.float32); out[n] = (x, w); after += list(word_db(x, w))
    top = lambda v: float(np.percentile(v, 98) - np.median(v)); log(f'  voice levelled: loudest words were {top(before):.1f} dB above normal, now {top(after):.1f} dB'); return out


PACE = 9.8      # letters a second in the finished voice, gaps included: the pace of the Shorts from December 30 to January 2


LIFT = 1.025      # Saurabh, Jan 2: Shorts 2 to 3% faster than that usual pace


def natural_speed(ep, seconds, wanted):
    """Some takes are spoken faster than others. Keep the usual speed, but never let the finished voice run past PACE."""
    n = sum(1 for ln in ep['lines'] for _, x in parts_of(ln['tts']) for c in spoken(soft_text(x))[0] if c.isalnum() or '\u0900' <= c <= '\u0963')
    return round(max(.94, min(wanted, PACE * seconds / n)) * LIFT, 3), n / seconds


def take_id(texts, voice, model, vs):
    import hashlib
    return hashlib.sha1(json.dumps([texts, voice, model, vs], ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:12]


def voice_elevenlabs(ep):
    import numpy as np
    key, voice = os.environ['ELEVENLABS_API_KEY'], os.environ.get('ELEVENLABS_VOICE_ID')
    if not voice: raise SystemExit('ELEVENLABS_VOICE_ID is not set')
    model = os.environ.get('ELEVENLABS_MODEL', 'eleven_multilingual_v2')
    vs = ep.get('voice_settings', {'stability': 0.58, 'similarity_boost': 0.8, 'style': 0.18, 'use_speaker_boost': True})
    quiet = {**vs, 'stability': max(.72, vs.get('stability', .5)), 'style': min(.05, vs.get('style', 0))}      # lines with check, checkmate or counting
    segs = [(i, who, t) for i, ln in enumerate(ep['lines']) for who, t in parts_of(soft_text(ln.get('full_tts') or ln['tts']).replace('...', '…'))]
    said = [spoken(t) for _, _, t in segs]; toks = [heard(*x) for x in said]; texts = [t for t, _ in said]
    # a take that was already paid for and approved is used again: takes/<id>.npz
    raw = []; tid = take_id(texts, voice, model, vs); kept = Path(os.environ['TAKE']) if os.environ.get('TAKE') else ROOT / 'takes' / f'{tid}.npz'
    if kept.exists():
        z = np.load(kept); raw = [(z[f'a{n}'].astype(np.float32) / 32767, [tuple(x) for x in z[f'w{n}']]) for n in range(len(segs))]; log(f'voice: using the approved take {tid}, no credits spent')
    for n, (i, who, _) in enumerate(segs if not raw else []):
        prev = ' '.join(texts[max(0, n - 2):n]); nxt = texts[n + 1] if n + 1 < len(segs) else ''
        try: got = _tts_line(texts[n], '' if who else prev, '' if who else nxt, key, VOICES[who]['id'] if who else voice, model, quiet if not who and SHOUTY.search(texts[n]) else vs)
        except SystemExit as ex:
            if not who: raise
            log(f'  voice "{who}" not available, using the main voice: {ex}'); got = _tts_line(texts[n], prev, nxt, key, voice, model, vs)
        a, w = _trim(*got)
        w = regroup(w, said[n][1])
        a, w, shut = close_gaps(a, toks[n], w)
        for g, d in shut: log(f'  gap closed ({d}s): {g}')
        a, f = squeeze(a); raw.append((a, [(f(x), f(y)) for x, y in w]))
    if not kept.exists(): RENDERS.mkdir(exist_ok=True); np.savez_compressed(RENDERS / f'take-{tid}.npz', **{f'a{n}': (np.clip(a, -1, 1) * 32767).astype(np.int16) for n, (a, _) in enumerate(raw)}, **{f'w{n}': np.array(w, float) for n, (_, w) in enumerate(raw)})
    mine = [n for n, sg in enumerate(segs) if not sg[1]]
    raw = calm(raw, mine)
    # a line can use just a part of an existing take: full_tts is what was recorded, tts the part that stays
    for n, (i, who, _) in enumerate(segs):
        ln = ep['lines'][i]
        if not ln.get('full_tts'): continue
        bare = lambda x: re.sub(r'[^\w\u0900-\u097f]', '', x); part = heard(*spoken(soft_text(ln['tts']))); k = len(part); a, w = raw[n]
        at = next((j for j in range(len(w) - k + 1) if [bare(x) for x in toks[n][j:j + k]] == [bare(x) for x in part]), None)
        if at is None or len(w) != len(toks[n]): raise SystemExit(f'line {i}: tts is not a part of full_tts')
        s = max(0.0, w[at][0] - .04) if not at else max((w[at - 1][1] + w[at][0]) / 2, w[at][0] - .05); e = len(a) / SR_V if at + k == len(w) else min((w[at + k - 1][1] + w[at + k][0]) / 2, w[at + k - 1][1] + .08)
        x = a[int(s * SR_V):int(e * SR_V)].copy(); f = int(.015 * SR_V); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
        raw[n] = (x, [(max(0, b - s), c - s) for b, c in w[at:at + k]]); toks[n] = part; texts[n] = ln['tts']; log(f'  line {i}: {len(a) / SR_V:.1f}s cut to {len(x) / SR_V:.1f}s')
    # short pauses, like the long videos: inside a line at most .42 s (cut to .28), between lines about .28
    full = sum(len(a) for a, _ in raw); tight = []
    for a, w in raw: a, f = squeeze(a, .42, .28); tight.append((a, [(f(x), f(y)) for x, y in w]))
    raw = tight; ep['_cut'] = (full - sum(len(a) for a, _ in raw)) / SR_V
    rates = [phrase_rate(toks[n][a:b], raw[n][1][a:b]) for n in mine if len(toks[n]) == len(raw[n][1]) for a, b in phrases(toks[n]) if b - a >= 3]
    target = float(np.median(rates)) if rates else 0
    ref = np.concatenate([raw[n][0] for n in mine])
    parts, lines, t = [], [[] for _ in ep['lines']], 0.0
    for n, (i, who, _) in enumerate(segs):
        a, w = raw[n]; ln = ep['lines'][i]; ends = n + 1 == len(segs) or segs[n + 1][0] != i
        if who: a = match_level(a, ref)
        elif target and not ln.get('keep_pace'):
            a, w, done = even_pace(a, toks[n], w, target)
            for ph, k in done: log(f'  slow phrase x{k}: {ph}')
        lines[i] += [(s + t, e + t) for s, e in w]
        p = float(ln.get('pause_after', 0)); old = (0.45 if re.search(r'[.?!।]["”]*$', texts[n]) else 0.25) + p if ends else 0.2
        gap = min(old, .28 + min(.3, .4 * p)) if ends else .2
        if ends and i == len(ep['lines']) - 2: gap = min(gap, .12)      # straight into the outro
        ep['_cut'] += old - gap
        parts += [a, np.zeros(int(gap * SR_V), np.float32)]; t += len(a) / SR_V + gap
        log(f'  line {i}{" (" + who + ")" if who else ""}: {len(a) / SR_V:.1f}s')
    return np.concatenate(parts), lines


KOKORO = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
def voice_free(ep):
    """Free local Hindi voice (Kokoro). No word timestamps: words get times spread across each line."""
    import numpy as np, requests
    CACHE.mkdir(parents=True, exist_ok=True)
    for f in ('kokoro-v1.0.onnx', 'voices-v1.0.bin'):
        if not (CACHE / f).exists():
            log(f'downloading {f} (once)'); r = requests.get(KOKORO + f, timeout=600); r.raise_for_status(); (CACHE / f).write_bytes(r.content)
    from kokoro_onnx import Kokoro
    k = Kokoro(str(CACHE / 'kokoro-v1.0.onnx'), str(CACHE / 'voices-v1.0.bin'))
    voice, speed = ep.get('free_voice', 'hm_omega'), float(ep.get('free_speed', 1.2))
    parts, lines, t = [], [], 0.0
    for i, ln in enumerate(ep['lines']):
        bits = []
        for who, txt in parts_of(ln.get('tts_free') or ln['tts']):
            txt = spoken(re.sub(r'\s*(\.\.\.|…)\s*', ', ', txt).strip(', '))[0]
            s, sr = k.create(txt, voice=VOICES[who]['free'] if who else voice, speed=speed, lang='hi')
            bits.append(np.asarray(s, np.float32))
        s = np.concatenate(bits)
        if sr != SR_V: s = np.interp(np.arange(int(len(s) * SR_V / sr)) * sr / SR_V, np.arange(len(s)), s).astype(np.float32)
        idx = np.where(np.abs(s) > 0.01)[0]
        if len(idx): s = s[max(0, idx[0] - int(.02 * SR_V)):idx[-1] + int(.05 * SR_V)]
        s, _ = squeeze(s)
        dur = len(s) / SR_V; rw = [w for w in ln['text'].split() if norm(w)]; tot = sum(len(w) + 1 for w in rw); c = t; tw = []
        for w in rw:
            d = dur * (len(w) + 1) / tot; tw.append((c, c + d * .9)); c += d
        lines.append(tw); gap = (0.45 if re.search(r'[.?!।]$', (ln.get('tts_free') or ln['tts']).strip()) else 0.25) + float(ln.get('pause_after', 0))
        parts += [s, np.zeros(int(gap * SR_V), np.float32)]; t += dur + gap
        log(f'  line {i}: {dur:.1f}s')
    return np.concatenate(parts), lines


def estimate_times(ep, total):
    """For a recorded voice: spread lines (by length) and their words across the recording."""
    lens = [len(ln['text']) for ln in ep['lines']]; gap = 0.25; speak = max(1.0, total - gap * (len(lens) - 1))
    t, out = 0.0, []
    for ln, L in zip(ep['lines'], lens):
        d = speak * L / sum(lens); rw = [w for w in ln['text'].split() if norm(w)]; tot = sum(len(w) + 1 for w in rw); c = t; tw = []
        for w in rw:
            wd = d * (len(w) + 1) / tot; tw.append((c, c + wd * .9)); c += wd
        out.append(tw); t += d + gap + float(ln.get('pause_after', 0))
    return out


def map_words(ep, line_times):
    """Roman caption words get times from the spoken words at the same relative position in the line."""
    words, out = [], []
    for i, (ln, tw) in enumerate(zip(ep['lines'], line_times)):
        rw = [w for w in ln['text'].split() if norm(w)]
        said = {'0': 4, '1500': 9} if any(s['type'] == 'pdf_poster' for s in ln.get('scenes', [])) else {}      # digits take longer to say than to write
        lens = [said.get(w, len(w)) for w in rw]; tot = sum(lens); c = 0
        for w, L in zip(rw, lens):
            k = min(len(tw) - 1, int((c + L * 0.15) / tot * len(tw))); c += L
            words.append({'w': w, 'line': i, 's': round(tw[k][0], 3), 'e': round(tw[k][1], 3)})
        lw = [w for w in words if w['line'] == i]
        for a, b in zip(lw, lw[1:]):
            if b['s'] <= a['s']: b['s'] = round(a['s'] + 0.06, 3)
        for a, b in zip(lw, lw[1:]): a['e'] = max(a['e'], round(b['s'] - .01, 3))
        out.append({'i': i, 'start': lw[0]['s'], 'end': round(max(tw[-1][1], lw[-1]['s'] + .1), 3)})
    return words, out


FINAL_LUFS = float(os.environ.get('FINAL_LUFS', '-14.5'))  # same loudness for every video
def loudness(f):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(f), '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, check=True).stderr
    return float(re.search(r'I:\s+(-?[\d.]+) LUFS', r[r.rindex('Summary'):]).group(1))


def level_voice(f, target=-24.0):
    """Bring the narration to one fixed level before mixing, so sounds and music always sit the same distance below it."""
    tmp = Path(f).with_suffix('.lv.wav')
    sh('ffmpeg', '-v', 'error', '-y', '-i', f, '-af', f'volume={target - loudness(f):.2f}dB', '-c:a', 'pcm_f32le', tmp); os.replace(tmp, f)


def master(mix, out):
    """Raise the mix to FINAL_LUFS; the limiter catches loud taps, and the level is measured and corrected afterwards."""
    gain = FINAL_LUFS - loudness(mix)
    for _ in range(4):
        sh('ffmpeg', '-v', 'error', '-y', '-i', mix, '-af', f'aresample=192000,volume={gain:.2f}dB,alimiter=limit=0.82:attack=2:release=60:level=disabled,aresample=48000', '-c:a', 'pcm_s16le', out)
        got = loudness(out)
        if abs(got - FINAL_LUFS) < .15: break
        gain += FINAL_LUFS - got
    log(f'final loudness {got:.1f} LUFS')


def pick(state, slot):
    """The next episode for a morning or evening run: the lowest number not posted yet whose "slot" is this one (or that has no slot)."""
    done = {x['ep'] for x in state.get('log', [])}
    for f in sorted((ROOT / 'episodes').glob('ep-*.json')):
        e = json.loads(f.read_text()); k = int(f.stem[3:])
        if k not in done and (not slot or e.get('slot') in (None, slot)): return k
    return None


def posted_today(state, slot, now=None):
    """The episode this slot already posted today (India time), or None. Lets a backup run step in only when the first one never ran."""
    from datetime import datetime, timedelta, timezone
    ist = timezone(timedelta(hours=5, minutes=30)); today = (now or datetime.now(ist)).strftime('%Y-%m-%d')
    for x in state.get('log', []):
        at = datetime.strptime(x['at'], '%Y-%m-%d %H:%M UTC').replace(tzinfo=timezone.utc).astimezone(ist).strftime('%Y-%m-%d')
        f = ROOT / 'episodes' / f"ep-{x['ep']:03d}.json"
        if at == today and f.exists() and json.loads(f.read_text()).get('slot') == slot: return x['ep']
    return None


def check_folders(posting, now=None):
    """AutoReel watches one folder per month. Stop before spending voice credits if this month has no AutoReel Zap yet."""
    from datetime import datetime, timedelta, timezone
    month = (now or datetime.now(timezone(timedelta(hours=5, minutes=30)))).strftime('%B')
    need = [k for k, on in (('instagram', posting['instagram_via'] == 'autoreel'), ('youtube_shorts', posting['youtube_shorts'] == 'on')) if on]
    missing = [k for k in need if month not in posting['connected_months'][k]]
    if missing: raise SystemExit(f'No AutoReel Zap for {month} yet ({", ".join(missing)}). Create it in AutoReel, then add {month} to connected_months in pipeline/posting.json.')
    return month


COVER_S = .2


def add_cover(video, cover, out):
    """Instagram takes its cover from a frame of the video. Put the designed cover on the last 0.2 s and return that moment in ms.
    (Instagram could also fetch a picture by link, but if that fetch failed the whole reel would fail.)"""
    d = duration(video)
    sh('ffmpeg', '-v', 'error', '-y', '-i', video, '-loop', '1', '-framerate', '30', '-t', str(COVER_S), '-i', cover, '-filter_complex',
       f'[0:v]fps=30,scale=1080:1920,setsar=1,format=yuv420p[a];[1:v]scale=1080:1920,setsar=1,format=yuv420p[b];[a][b]concat=n=2:v=1:a=0[v];[0:a]apad=pad_dur={COVER_S}[s]',
       '-map', '[v]', '-map', '[s]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-maxrate', '8M', '-bufsize', '16M', '-pix_fmt', 'yuv420p',
       '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', '-t', f'{d + COVER_S:.3f}', out)
    return int((d + COVER_S / 2) * 1000)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--ep', type=int); ap.add_argument('--file'); ap.add_argument('--voice', default='auto', choices=['auto', 'free', 'elevenlabs'])
    ap.add_argument('--audio'); ap.add_argument('--slot', choices=['morning', 'evening']); ap.add_argument('--no-upload', action='store_true'); ap.add_argument('--voice-only', action='store_true')
    a = ap.parse_args()
    import numpy as np, soundfile as sf
    state = json.loads(STATE.read_text()) if STATE.exists() else {'next_ep': 1, 'log': []}
    if a.slot and not a.ep and not a.file and posted_today(state, a.slot): log(f'the {a.slot} reel is already up today (episode {posted_today(state, a.slot)}): nothing to do'); return
    n = a.ep or (0 if a.file else pick(state, a.slot))
    if n is None: log(f'nothing left to post for: {a.slot or "any time"}. Add an episode with this slot.'); return
    epf = Path(a.file).resolve() if a.file else ROOT / 'episodes' / f'ep-{n:03d}.json'
    if a.file: n = json.loads(epf.read_text()).get('id', 0); a.no_upload = True
    if not epf.exists(): raise SystemExit(f'No episode file for episode {n}: {epf.name}. Add it, then re-run.')
    ep = json.loads(epf.read_text()); validate(ep)
    log(f'episode {n}: {ep.get("topic")}')
    if not (a.no_upload or a.voice_only): check_folders(json.loads((ROOT / 'pipeline' / 'posting.json').read_text()))

    if BUILD.exists(): shutil.rmtree(BUILD)
    BUILD.mkdir(); shutil.copytree(ENGINE / 'web', BUILD / 'web'); shutil.copytree(ENGINE / 'tools', BUILD / 'tools')
    data = BUILD / 'web' / 'data'; data.mkdir(exist_ok=True)

    mode = a.voice
    if mode == 'auto': mode = 'elevenlabs' if os.environ.get('ELEVENLABS_API_KEY') else 'free'
    if a.audio:
        mode = 'recording'; tmp = BUILD / 'rec.wav'
        sh('ffmpeg', '-v', 'error', '-y', '-i', a.audio, '-ac', '1', '-ar', str(SR_V), tmp)
        audio, _ = sf.read(tmp); line_times = estimate_times(ep, len(audio) / SR_V)
    else:
        log(f'voice: {mode}')
        audio, line_times = voice_elevenlabs(ep) if mode == 'elevenlabs' else voice_free(ep)
    speed = float(ep.get('speed', os.environ.get('VOICE_SPEED', '1.0' if mode == 'elevenlabs' else '1.0')))
    if mode == 'elevenlabs':
        if a.voice_only: log('voice made'); return
        was = speed; speed, rate = natural_speed(ep, len(audio) / SR_V + ep.pop('_cut', 0), speed)      # the pace is the speaking pace: cut pauses must not slow the voice down
        log(f'pace: {rate:.1f} letters a second as spoken, speed x{speed} (asked x{was})')
    raw = BUILD / 'voice_raw.wav'; sf.write(raw, audio, SR_V)
    voice_wav = BUILD / 'voice.wav'
    filt = 'highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=5:release=90'
    if abs(speed - 1) > 0.01:
        filt = f'atempo={speed},' + filt
        line_times = [[(s / speed, e / speed) for s, e in tw] for tw in line_times]
    sh('ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', filt, '-ar', '48000', '-ac', '1', voice_wav)
    vdur = duration(voice_wav); log(f'voice {vdur:.1f}s (speed x{speed})')
    chars = sum(len(l['tts']) for l in ep['lines']); exp = chars / 14.0
    if not (0.4 * exp < vdur < 2.5 * exp): raise SystemExit(f'voice length {vdur:.1f}s looks wrong (expected ~{exp:.0f}s): refusing to publish')

    words, lines = map_words(ep, line_times)
    end = round(lines[-1]['end'] + OUTRO, 3)
    (data / 'episode.js').write_text('const EP = ' + json.dumps(ep, ensure_ascii=False) + ';\n')
    (data / 'timing.js').write_text('const WORDS = ' + json.dumps(words, ensure_ascii=False) + ';\nconst LINES = ' + json.dumps(lines) + f';\nconst END = {end};\n')

    env = {**os.environ, 'NODE_PATH': str(ROOT / 'engine' / 'node_modules')}
    chk = sh('node', 'tools/render.js', 'check', cwd=BUILD, env=env)
    log(chk.strip().splitlines()[-1])
    if 'CHECK OK' not in chk: raise SystemExit('engine check failed:\n' + chk[-3000:])
    sh('node', 'tools/render.js', 'cues', 'cues.json', cwd=BUILD, env=env)
    level_voice(voice_wav)
    sh(sys.executable, ROOT / 'pipeline' / 'mix.py', voice_wav, BUILD / 'cues.json', BUILD / 'mix.wav')
    master(BUILD / 'mix.wav', BUILD / 'final.wav')
    log('rendering…'); t0 = time.time()
    sh('node', 'tools/render.js', 'video', 'silent.mp4', cwd=BUILD, env=env)
    log(f'rendered in {time.time() - t0:.0f}s')
    RENDERS.mkdir(exist_ok=True)
    out = RENDERS / f'ep-{n:03d}.mp4'
    sh('ffmpeg', '-v', 'error', '-y', '-i', BUILD / 'silent.mp4', '-i', BUILD / 'final.wav', '-map', '0:v', '-map', '1:a',
       '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-maxrate', '6M', '-bufsize', '12M', '-pix_fmt', 'yuv420p',
       '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', '-shortest', out)
    thumb = RENDERS / f'ep-{n:03d}-thumbnail.jpg'
    sh('ffmpeg', '-v', 'error', '-y', '-ss', '1.6', '-i', out, '-frames:v', '1', '-q:v', '2', thumb)
    sh('ffmpeg', '-v', 'error', '-y', '-i', out, '-vf', 'fps=1,scale=216:384,tile=10x9:padding=4', '-frames:v', '1', RENDERS / f'ep-{n:03d}-sheet.jpg')
    vd = duration(out); log(f'{out.name}: {vd:.1f}s, {out.stat().st_size / 1e6:.1f} MB')
    if abs(vd - end) > 1.0: raise SystemExit('rendered length does not match the timeline')
    if vd > 89.5: log(f'WARNING: {vd:.0f}s is longer than 90 s: Instagram may refuse it as a Reel; shorten the script')

    link = None
    if not a.no_upload:
        sys.path.insert(0, str(ROOT / 'pipeline'))
        from upload_drive import upload, upload_thumbnail
        post = ep.get('post', {})
        from upload_drive import upload_set
        POSTING = json.loads((ROOT / 'pipeline' / 'posting.json').read_text())
        from datetime import datetime, timedelta, timezone
        month = datetime.now(timezone(timedelta(hours=5, minutes=30))).strftime('%B')
        meta = {'title': post.get('title') or ep.get('topic', ''), 'description': post.get('description', ''), 'tags': post.get('tags', [])}
        # Instagram: through Zapier (the main folder), or through AutoReel (Instagram / <month>) when "instagram_via" in posting.json is "autoreel"
        cover = ROOT / 'covers' / f'ep-{n:03d}.jpg'; cover = cover if ep.get('cover') and cover.exists() else None
        ig, ig_meta = out, dict(meta)
        # Instagram only: the first comment (an app cannot pin it) and the line about the free PDF, above the hashtags
        if ep.get('comment'): ig_meta['starterComment'] = ep['comment']
        if ep.get('instagram_note'):
            words, tag, tags = meta['description'].partition(' #'); ig_meta['description'] = words + '\n\n' + ep['instagram_note'] + ('\n\n#' + tags if tag else '')
        if cover:
            try: ig_meta['thumbOffsetMs'] = add_cover(out, cover, RENDERS / f'ep-{n:03d}-instagram.mp4'); ig = RENDERS / f'ep-{n:03d}-instagram.mp4'
            except Exception as ex: log('cover skipped, the reel still goes out:', ex)
        if 'thumbOffsetMs' not in ig_meta: ig_meta['thumbOffsetMs'] = 1600    # the title frame, never a blank first frame
        if POSTING['instagram_via'] == 'autoreel': link = upload_set(['Instagram', month], ig, ig_meta)
        else: link = upload(out, f'Ep {n:03d} - {ep.get("topic", "")}', post.get('title', ''), post.get('description', ''), post.get('tags', []))
        log('uploaded:', link)
        # YouTube: through AutoReel (YouTube / Shorts / <month>), only reels that pass every check in youtube_guard.py
        if POSTING['youtube_shorts'] == 'on':
            import youtube_guard
            why = youtube_guard.check(n, ep, mode)
            if why: log('YouTube: skipped,', why)
            else:
                try: log('YouTube:', upload_set(['YouTube', 'Shorts', month], out, meta, cover)); youtube_guard.note(n)
                except Exception as ex: log('YouTube upload to Drive failed (Instagram is not affected):', ex)
        try: log('thumbnail:', upload_thumbnail(thumb, f'Ep {n:03d} - thumbnail.jpg'))
        except Exception as ex: log('thumbnail upload failed (video already uploaded):', ex)
        state.setdefault('log', []).append({'ep': n, 'topic': ep.get('topic'), 'voice': mode, 'at': time.strftime('%Y-%m-%d %H:%M UTC', time.gmtime()), 'drive': link})
        state['next_ep'] = pick(state, None) or n + 1
        STATE.parent.mkdir(exist_ok=True); STATE.write_text(json.dumps(state, indent=1, ensure_ascii=False) + '\n')
    print(json.dumps({'ep': n, 'video': str(out), 'drive': link}))


if __name__ == '__main__':
    main()
