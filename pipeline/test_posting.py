"""Tests for posting. Nothing is uploaded: Drive is a pretend one. Run: python -m unittest pipeline/test_posting.py -v"""
import json, sys, types, unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest import mock
ROOT = Path(__file__).resolve().parent.parent; sys.path.insert(0, str(ROOT / 'pipeline'))
for m in ('google', 'google.oauth2', 'google.oauth2.credentials', 'googleapiclient', 'googleapiclient.discovery', 'googleapiclient.http'):
    try: __import__(m)
    except ImportError: sys.modules[m] = mock.MagicMock()
import run_episode as R, upload_drive as U, youtube_guard as G
IST = timezone(timedelta(hours=5, minutes=30))
EPS = {int(f.stem[3:]): json.loads(f.read_text()) for f in sorted((ROOT / 'episodes').glob('ep-*.json'))}
STATE = json.loads((ROOT / 'state' / 'progress.json').read_text()); DONE = {x['ep'] for x in STATE['log']}
NEXT = {n: e for n, e in EPS.items() if n not in DONE}
u16 = lambda s: len(s.encode('utf-16-le')) // 2


class Drive:
    """A pretend Drive that remembers the order of uploads and can fail on one file."""
    def __init__(s): s.items, s.fail = [], None
    def files(s): return s
    def list(s, q, **k):
        import re
        par = re.search(r"'([^']+)' in parents", q); name = re.search(r"name='([^']+)'", q)
        s._r = {'files': [f for f in s.items if (not par or f['p'] == par[1]) and (not name or f['name'] == name[1])]}; return s
    def create(s, body, media_body=None, fields=None):
        f = {'id': f"id{len(s.items)}", 'name': body['name'], 'p': (body.get('parents') or ['root'])[0], 'webViewLink': 'link/' + body['name'], 'media': media_body}
        s._r = f; s._new = f; return s
    def execute(s, num_retries=0):
        f = s.__dict__.pop('_new', None)
        if f:
            if s.fail and f['name'].endswith(s.fail): raise OSError('network down')
            s.items.append(f)
        return s._r
    def names(s): return [f['name'] for f in s.items if f['media'] is not None]


class Uploads(unittest.TestCase):
    def setUp(s):
        s.d = Drive(); mem = lambda data, **k: data
        ps = [mock.patch.object(U, 'service', lambda: s.d), mock.patch.object(U, 'MediaFileUpload', lambda p, **k: p), mock.patch('googleapiclient.http.MediaInMemoryUpload', mem)]
        for p in ps: p.start(); s.addCleanup(p.stop)
    META = {'title': 'राजा घूमने निकला 🚶', 'description': 'Asli game #chess', 'tags': ['chess', 'king walk']}
    def send(s): return U.upload_set(['Instagram', 'January'], 'v.mp4', s.META)
    def test_words_arrive_before_the_video(s):
        s.send(); self_names = s.d.names(); s.assertEqual([n.rsplit('.', 1)[1] for n in self_names], ['json', 'mp4'])
        w = json.loads(s.d.items[-2]['media']); s.assertEqual((w['caption'], w['privacy'], w['tags']), ('Asli game #chess', 'public', ['chess', 'king walk'])); s.assertIs(w['aiGenerated'], True)
    def test_running_twice_posts_once(s):
        a = s.send(); b = s.send(); s.assertEqual(a, b); s.assertEqual(len(s.d.names()), 2)
    def test_crash_halfway_then_retry(s):
        s.d.fail = '.mp4'
        with s.assertRaises(OSError): s.send()
        s.d.fail = None; s.send(); s.assertEqual(len(s.d.names()), 2)
    def test_nothing_lands_in_the_folder_zapier_watches(s):
        s.send(); root = next(f['id'] for f in s.d.items if f['name'].startswith('Chess Shorts')); s.assertFalse([f for f in s.d.items if f['p'] == root and f['media'] is not None])


class Picking(unittest.TestCase):
    def log(s, *x): return {'log': [{'ep': n, 'at': at} for n, at in x]}
    def test_each_slot_takes_its_own_reel(s):
        for slot in ('morning', 'evening'):
            n = R.pick(STATE, slot); s.assertTrue(n is None or EPS[n].get('slot') in (None, slot))
    def test_backup_waits_if_already_posted(s):
        e = next(n for n, x in EPS.items() if x.get('slot') == 'evening'); st = s.log((e, '2027-01-02 12:30 UTC'))
        s.assertEqual(R.posted_today(st, 'evening', datetime(2027, 1, 2, 20, 17, tzinfo=IST)), e)
        s.assertIsNone(R.posted_today(st, 'morning', datetime(2027, 1, 2, 20, 17, tzinfo=IST)))
        s.assertIsNone(R.posted_today(st, 'evening', datetime(2027, 1, 3, 17, 0, tzinfo=IST)))
    def test_a_posted_reel_is_never_picked_again(s):
        st = {'log': list(STATE['log'])}; seen = []
        while (n := R.pick(st, 'evening')): seen.append(n); st['log'].append({'ep': n})
        s.assertEqual(len(seen), len(set(seen))); s.assertFalse(set(seen) & DONE)


class Folders(unittest.TestCase):
    P = {'youtube_shorts': 'on', 'instagram_via': 'autoreel', 'connected_months': {'instagram': ['January'], 'youtube_shorts': ['January']}}
    def test_connected_month_is_fine(s): s.assertEqual(R.check_folders(s.P, datetime(2027, 1, 31)), 'January')
    def test_month_without_a_zap_stops_early(s):
        with s.assertRaises(SystemExit): R.check_folders(s.P, datetime(2027, 2, 1))
    def test_switches_file(s):
        p = json.loads((ROOT / 'pipeline' / 'posting.json').read_text()); s.assertIn(p['youtube_shorts'], ('on', 'off')); s.assertIn(p['instagram_via'], ('autoreel', 'zapier'))


class YouTube(unittest.TestCase):
    def ok(s, n, day='2027-02-20', mode='elevenlabs', log=()):
        long, q = {'log': []}, []
        with mock.patch.object(G, 'load', lambda f, d: list(log) if f == G.LOG else (long if 'long.json' in str(f) else q)): return G.check(n, EPS[n], mode, day)
    good = property(lambda s: next(n for n, e in NEXT.items() if e.get('youtube', {}).get('post') is True))
    def test_good_reel_passes(s): s.assertIsNone(s.ok(s.good))
    def test_one_a_day(s): s.assertIn('already up today', s.ok(s.good, log=[{'ep': 1, 'date': '2027-02-20'}]))
    def test_never_twice(s): s.assertIn('already on YouTube', s.ok(s.good, log=[{'ep': s.good, 'date': '2027-01-01'}]))
    def test_free_voice_is_blocked(s): s.assertIn('voice', s.ok(s.good, mode='free'))
    def test_unreviewed_is_blocked(s): s.assertIn('not reviewed', G.check(999, {'lines': []}, 'elevenlabs', '2027-02-20'))


class Words(unittest.TestCase):
    """Limits of both apps, on every reel still to come."""
    def test_every_upcoming_reel(s):
        titles = set()
        for n, e in NEXT.items():
            with s.subTest(ep=n):
                p = e['post']; t = U.yt_title(p['title']); R.validate(e)
                s.assertTrue(0 < u16(t) <= 100); s.assertTrue(p['description'].strip()); s.assertLessEqual(u16(p['description']), 2200); s.assertLessEqual(p['description'].count('#'), 30)
                s.assertFalse(set('<>') & set(p['description'])); s.assertLessEqual(sum(len(x) + (3 if ' ' in x else 1) for x in p['tags']), 500); s.assertNotIn(t, titles); titles.add(t); s.assertIn('youtube', e)
                c = e.get('comment', ''); s.assertTrue(c.isascii(), 'no emojis in the comment'); s.assertLessEqual(len(c), 300)
                if e.get('cover'): s.assertTrue((ROOT / 'covers' / f'ep-{n:03d}.jpg').exists())


class Voice(unittest.TestCase):
    def test_shouted_word_is_turned_down(s):
        import numpy as np
        sr = R.SR_V; tone = lambda d, a: (a * np.sin(2 * np.pi * 180 * np.arange(int(d * sr)) / sr)).astype(np.float32)
        w = [(k * .4 + .02, k * .4 + .38) for k in range(6)]; line = lambda amps: (np.concatenate([tone(.4, a) for a in amps]), w)
        out = R.calm([line([.08] * 6), line([.08] * 5 + [.4]), line([.25] * 6)], [0, 1, 2])
        lv = [float(np.sqrt(np.mean(x[int((a + .1) * sr):int((b - .1) * sr)] ** 2))) for x, ww in out for a, b in ww]; s.assertLess(20 * np.log10(max(lv) / np.median(lv)), 3); s.assertEqual([len(x) for x, _ in out], [int(.4 * sr) * 6] * 3)
    def test_checkmate_is_said_in_one_breath(s):
        s.assertEqual(R.soft_text('ऊँट d8 पे। चेकमेट।'), 'ऊँट d8 पे, चेकमेट।'); s.assertEqual(len(R.soft_text('चाल। चेक। भागो!').split()), 3)
        for n, e in NEXT.items():
            for l in e['lines']: s.assertEqual(len(R.soft_text(l['tts']).split()), len(l['tts'].split()))


class Pace(unittest.TestCase):
    def test_fast_take_is_slowed_to_the_usual_pace(s):
        e = EPS[29]; n = R.natural_speed(e, 1, 9)[1]; s.assertLess(R.natural_speed(e, n / 10.5, 1.1)[0], 1.0); s.assertEqual(R.natural_speed(e, n / 8, 1.1)[0], round(1.1 * R.LIFT, 3))


class Guide(unittest.TestCase):
    def test_pdf_is_instagram_only(s):
        src = (ROOT / 'pipeline' / 'run_episode.py').read_text(); s.assertIn("upload_set(['YouTube', 'Shorts', month], out, meta, cover)", src)
        for n, e in NEXT.items():
            if any(sc['type'] == 'pdf_poster' for l in e['lines'] for sc in l['scenes']): s.assertIs(e['youtube']['post'], False, f'ep {n} says PDF, so it must not go to YouTube')
            s.assertNotIn('PDF', e['post']['description'])


if __name__ == '__main__': unittest.main()
