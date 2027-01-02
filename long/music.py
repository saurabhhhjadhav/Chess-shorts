"""Background beats, all made in code. beat(style, seconds, cuts) -> mono track with a drop at every new part."""
import numpy as np
SR = 48000; r = np.random.default_rng(3); T = lambda d: np.arange(int(d * SR)) / SR
def lp(x, a):
    from scipy.signal import lfilter; return lfilter([a], [1, a - 1], x)
def hp(x, a): return x - lp(x, a)
def kick(): t = T(.42); return np.sin(2 * np.pi * (46 * t + 9.5 * (1 - np.exp(-t * 26)))) * np.exp(-t * 7.5) + .25 * np.exp(-t * 260)
def snare(): t = T(.22); return (hp(r.standard_normal(len(t)), .35) * np.exp(-t * 20) * .55 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 28) * .5)
def clap(): t = T(.22); n = hp(r.standard_normal(len(t)), .4); e = sum(np.where(t >= d, np.exp(-(t - d) * k), 0) for d, k in ((0, 160), (.011, 160), (.022, 24))); return n * e * .42
def hat(o=False): t = T(.2 if o else .05); return hp(r.standard_normal(len(t)), .75) * np.exp(-t * (18 if o else 85)) * .3
def sub(f, d): t = T(d); g = np.minimum(1, t / .008) * np.minimum(1, (d - t) / .04); return np.tanh(3.2 * np.sin(2 * np.pi * f * t) + .5 * np.sin(4 * np.pi * f * t)) * g * np.exp(-t * 2.5) * .24
def dha(f=92): t = T(.34); return np.sin(2 * np.pi * (f * t + 2.2 * np.sin(t * 9) * t)) * np.exp(-t * 9) * .75 + np.sin(2 * np.pi * 415 * t) * np.exp(-t * 22) * .3
def tin(f=440): t = T(.2); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.02 * t)) * np.exp(-t * 20) * .34
def sitar(f, d=.9):
    n = int(SR / f); b = r.uniform(-1, 1, n); b = (b + np.roll(b, 1)) / 2; m = int(d * SR); o = np.zeros(m); p = 0
    for i in range(0, m, n):
        k = min(n, m - i); o[i:i + k] = b[:k]; b = .9965 * (.62 * b + .38 * np.roll(b, 1))
    t = np.arange(m) / SR; o = np.tanh(o * 2.6) * .5 + .28 * hp(np.tanh(o * 7), .5); return o * np.minimum(1, (d - t) / .08) * .5
def saw(f, d, k=9): t = T(d); x = sum(2 * ((f * c * t) % 1) - 1 for c in (1, 1.006, .994)) / 3; return lp(x, .4) * np.exp(-t * k) * np.minimum(1, (d - t) / .01) * .6
def crash(): t = T(1.5); return hp(r.standard_normal(len(t)), .6) * np.exp(-t * 3.2) * .22

# one pattern = 2 bars of 16 steps
DESI = dict(bpm=96, root=146.8,
    kick='x..x..x...x.....x..x..x....x..x.', clap='....x.......x.......x.......x..x', hat='x.xxx.x.x.xxx.xxx.xxx.x.x.xxxxxx',
    dha='x.....x...x.....x.....x..x......', tin='..x.x..x.x..x.x...x.x..x.x..xxxx',
    riffs=['0..1..4...5..4..1..0.....1..0...', '7..5..4...5..7..8..7..5..4..1.0.', '0...0.1.4..5..7...5..4.1.0......', '12..11.8..7..5..4..5..4..1..0...'],
    bass='0.....0...0.....1.....1...0.....')
GAME = dict(bpm=124, root=130.8,
    kick='x...x...x...x...x...x...x...x.x.', clap='....x.......x.......x.......x...', hat='..x...x...x...x...x...x...x.x.x.',
    dha='.' * 32, tin='.' * 32,
    riffs=['0..3..7..3..0..3..8..7..3..5..3.', '0..3..7..10.7..3..12.10.7..8..7.', '7..7.5.3..0..3..7..7.8.7..5..3..', '12..10..8..7..8..7..5..3..0.....'],
    bass='0.0.0.0.0.0.0.0.-4.-4.-4.-4.-2.-2.-2.-2.')
def steps(s):
    if set(s) <= set('x.'): return [(i, 0) for i, c in enumerate(s) if c == 'x']
    import re; out, i = [], 0                       # one sign = one step; numbers are notes ("10" takes two steps, "-4" one)
    for m in re.finditer(r'-?\d+|\.', s):
        if m[0] != '.': out.append((i, int(m[0])))
        i += 1 if m[0][0] == '-' else len(m[0])
    return [(i, n) for i, n in out if i < 32]
def beat(style, sec, cuts=()):
    P = dict(desi=DESI, game=GAME)[style]; st = 60 / P['bpm'] / 4; N = int(sec * SR); d, m = np.zeros(N + SR * 3), np.zeros(N + SR * 3); hit = lambda o, x, t, g=1: o.__setitem__(slice(int(t * SR), int(t * SR) + len(x)), o[int(t * SR):int(t * SR) + len(x)] + x * g) if 0 <= t < sec else None
    f = lambda n, o=1: P['root'] * o * 2 ** (n / 12); ks, cl, h, ho, dh, tn = kick(), clap() + .6 * snare(), hat(), hat(True), dha(), tin(); cache = {}
    def note(kind, n):
        if (kind, n) not in cache: cache[kind, n] = sitar(f(n), 1.0) if kind == 's' else saw(f(n, 2), .3) if kind == 'g' else sub(f(n, .5) if style == 'game' else f(n, .375 if False else .5), .42)
        return cache[kind, n]
    cuts = sorted(cuts); part = lambda t: sum(c <= t for c in cuts); k, bar = 0, 32 * st
    while k * bar < sec:
        t0 = k * bar; p = part(t0 + .01); thin = k % 8 == 7; riff = steps(P['riffs'][(p + k // 2) % 4])
        for i, _ in steps(P['kick']): hit(d, ks, t0 + i * st, .6) if not (thin and i > 15) else None
        for i, _ in steps(P['clap']): hit(d, cl, t0 + i * st, .8)
        for i, _ in steps(P['hat']): hit(d, ho if i % 16 == 14 else h, t0 + i * st, .55 if i % 4 else .8) if k % 4 or k == 0 else None
        for i, _ in steps(P['dha']): hit(d, dh, t0 + i * st, .6)
        for i, _ in steps(P['tin']): hit(d, tn, t0 + i * st, .5)
        for i, n in steps(P['bass']): hit(d, note('b', n), t0 + i * st, .7)
        if k % 4 != 3:                                  # leave every 4th pattern to the drums
            for i, n in riff: hit(m, note('s' if style == 'desi' else 'g', n), t0 + i * st, .85)
        k += 1
    e = np.zeros_like(m)                                # a little room around the melody
    for dl, g in ((3 * st, .32), (6 * st, .16)): q = int(dl * SR); e[q:] += m[:-q] * g
    x = d + (1.7 if style == 'desi' else 2.1) * (m + e); x = hp(x, 2 * np.pi * 70 / SR)   # no rumble: phone speakers cannot play it
    for c in cuts:                                      # stop for a beat before every new part, then drop back in
        a, b = int(max(0, c - .55) * SR), int(c * SR); w = np.ones(b - a); w *= np.linspace(1, 0, len(w)) ** 2; x[a:b] *= w; hit(x, crash(), c)
    x = np.tanh(x[:N] * .8); fi, fo = int(.05 * SR), int(1.5 * SR); x[:fi] *= np.linspace(0, 1, fi); x[-fo:] *= np.linspace(1, 0, fo)
    return x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * .1


def soften(x):
    """Take the sharp edges off and leave room for the voice (1 to 4 kHz), then bring it back to the same level."""
    y = lp(lp(x, .22), .35); return y / (np.sqrt(np.mean(y ** 2)) + 1e-9) * .1


def from_file(path, seconds):
    """A real track, looped to the length of the video. Each loop starts where its beat lines up with the end of the last one."""
    import subprocess
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    on = np.where(np.abs(x) > .01)[0]; x = x[on[0]:on[-1] + 1]; N = int(seconds * SR); X = int(1.5 * SR); h = SR // 100; w = 4 * SR
    E = np.log(np.sqrt((x[:len(x) // h * h].reshape(-1, h) ** 2).mean(1)) + 1e-3); on_ = np.maximum(0, np.diff(E, prepend=E[0])); n = w // h; best = (-9, 0, 0); z = lambda a: (a - a.mean()) / (a.std() + 1e-9)
    from scipy.signal import fftconvolve
    for end in range(len(on_) - 2500, len(on_) - 50, 20):      # leave the track at a point (last 25 s) ...
        tail = z(on_[end - n:end]); head = on_[:3000 + n]; c = fftconvolve(head, tail[::-1], 'valid') / n; m = np.convolve(head, np.ones(n) / n, 'valid'); s = np.sqrt(np.maximum(np.convolve(head ** 2, np.ones(n) / n, 'valid') - m ** 2, 1e-12)); c = c / s; o = int(c.argmax())
        if c[o] > best[0]: best = (float(c[o]), o, end)      # ... and come back in (first 30 s) where the same beat is playing
    y = x[:best[2] * h].copy(); nxt = x[best[1] * h + w - X:best[2] * h]; f = np.linspace(0, 1, X)
    while len(y) < N: y = np.concatenate([y[:-X], y[-X:] * np.cos(f * np.pi / 2) + nxt[:X] * np.sin(f * np.pi / 2), nxt[X:]])
    y = y[:N]; k = int(.6 * SR); y[:k] *= np.linspace(0, 1, k); k = int(1.5 * SR); y[-k:] *= np.linspace(1, 0, k); print(f'music: {path.name}, loops line up {best[0]:.2f}'); return y
