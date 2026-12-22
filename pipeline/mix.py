"""Mix the narration with code-made sound effects (from the scenes' cues) and a quiet plucked music bed.

  python pipeline/mix.py <narration.wav> <cues.json> <out.wav>

Cue names: move · capture · whoosh · pop · click · thud · ding · boom · laser · slide_down. Everything is synthesised here,
so there are no audio files to license. The music ducks under the voice.
"""
import json, sys
import numpy as np
import soundfile as sf

SR = 48000
MUSIC_LEVEL = float(__import__('os').environ.get('MUSIC_LEVEL', '0.03'))  # background music volume (was 0.07)
rng = np.random.default_rng(3)


def env(n, a=.005, d=.2):
    t = np.arange(n) / SR
    return np.minimum(t / a, 1) * np.exp(-t / d)


def whoosh():
    n = int(.35 * SR); w = np.convolve(rng.standard_normal(n), np.ones(40) / 40, 'same'); t = np.arange(n) / SR
    return w * np.sin(np.pi * t / .35) ** 2 * 3
def pop(f=900):
    n = int(.12 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * f * t * (1 - t * 3)) * env(n, .002, .04)
def click():
    n = int(.08 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * 1800 * t) * .5 + rng.standard_normal(n) * .5) * env(n, .001, .012)
def thud():
    n = int(.35 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * 80 * t) + .4 * rng.standard_normal(n) * np.exp(-t / .02)) * env(n, .002, .1)
def ding():
    n = int(1.2 * SR); t = np.arange(n) / SR; return sum(np.sin(2 * np.pi * f * t) * env(n, .003, .4) for f in (1046, 1318, 1568)) / 3
def boom():
    n = int(1.0 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * (55 - 20 * t) * t) * env(n, .005, .35) * 1.5
def slide(f0, f1, d):
    n = int(d * SR); f = np.linspace(f0, f1, n); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .01, d)

def knock(f, g=1.0):
    """A wooden piece on a wooden board: a short bright tap, two wood resonances and a soft low body."""
    n = int(.16 * SR); t = np.arange(n) / SR
    tap = np.convolve(rng.standard_normal(n), np.ones(5) / 5, 'same') * np.exp(-t / .0035) * .9
    wood = np.sin(2 * np.pi * f * t) * np.exp(-t / .022) * .6 + np.sin(2 * np.pi * f * 2.42 * t) * np.exp(-t / .011) * .3
    low = np.sin(2 * np.pi * 165 * t) * np.exp(-t / .035) * .55
    return (tap + wood + low) * np.minimum(t / .0006, 1) * g
def move():
    return knock(540 * rng.uniform(.95, 1.06))
def capture():
    a, b = knock(760, .7), knock(430, 1.1); d = int(.055 * SR); out = np.zeros(d + len(b)); out[:len(a)] += a; out[d:] += b
    return out

SOUNDS = {'move': move, 'capture': capture, 'whoosh': whoosh, 'pop': lambda: pop(1000), 'click': click, 'thud': thud, 'ding': ding, 'boom': boom,
          'laser': lambda: slide(1500, 900, .3), 'slide_down': lambda: slide(600, 150, 1.2)}


def music(N, end):
    beat = 60 / 100; prog = [[261.6, 329.6, 392], [196, 246.9, 293.7], [220, 261.6, 329.6], [174.6, 220, 261.6]]
    m = np.zeros(N); k = 0; t = 0.0
    while t < end:
        ch = prog[(k // 8) % 4]; f = ch[k % 3] * (2 if k % 4 == 3 else 1); n = int(.5 * SR); tt = np.arange(n) / SR
        x = np.sin(2 * np.pi * f * tt) * env(n, .003, .18) + .3 * np.sin(4 * np.pi * f * tt) * env(n, .003, .08)
        i = int(t * SR); j = min(N, i + n); m[i:j] += x[:j - i]; t += beat / 2; k += 1
    fade = int(1.0 * SR); m[-fade:] *= np.linspace(1, 0, fade)
    return m


def main(voice_path, cues_path, out_path):
    cues = json.load(open(cues_path)); end = cues['duration']; N = int(end * SR)
    v, sr = sf.read(voice_path)
    if v.ndim > 1: v = v.mean(1)
    if sr != SR:
        v = np.interp(np.arange(int(len(v) * SR / sr)) * sr / SR, np.arange(len(v)), v)
    voice = np.zeros(N); voice[:min(N, len(v))] = v[:N]
    sfx = np.zeros(N)
    for name, t, g in cues['cues']:
        if name not in SOUNDS or t is None: continue
        x = SOUNDS[name](); i = int(max(0, t) * SR); j = min(N, i + len(x))
        if i < N: sfx[i:j] += g * x[:j - i]
    win = int(.15 * SR); lev = np.convolve(np.abs(voice), np.ones(win) / win, 'same')
    duck = 1 - .75 * np.clip(lev / (lev.max() * .25 + 1e-9), 0, 1)
    mix = voice + sfx + music(N, end) * MUSIC_LEVEL * duck
    mix /= max(1, np.abs(mix).max() / .95)
    sf.write(out_path, np.stack([mix, mix], 1), SR)


if __name__ == '__main__':
    main(*sys.argv[1:4])
