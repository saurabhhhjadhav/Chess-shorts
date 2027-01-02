"""Which reels also go to YouTube. Instagram gets every reel; YouTube is stricter, to stay clear of its "inauthentic content" rule
(the same template or story again and again can cost a channel its monetization). Every check must pass:

  1. the reel was reviewed for YouTube: "youtube": {"post": true, "why": "..."} in its episode file. Not reviewed = not posted.
  2. at most one video a day on the channel. A long video that day counts.
  3. the real voice, never the free preview voice.
  4. its opening line and its script are not close to anything from the last 30 uploads.
"""
import difflib, json, re
from datetime import datetime, timedelta, timezone
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent; LOG = ROOT / 'state' / 'youtube.json'
IST = timezone(timedelta(hours=5, minutes=30)); SAME_HOOK, SAME_SCRIPT = .45, .45
load = lambda f, d: json.loads(f.read_text()) if f.exists() else d
words = lambda e: re.findall(r'[a-z0-9]+', ' '.join(l['text'] for l in e['lines']).lower())
like = lambda a, b: difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()


def check(n, ep, mode, today=None):
    """None if the reel may go to YouTube, otherwise the reason it may not."""
    today = today or datetime.now(IST).strftime('%Y-%m-%d'); y, log = ep.get('youtube'), load(LOG, [])
    if not y: return 'not reviewed for YouTube yet'
    if y.get('post') is not True: return 'reviewed and skipped: ' + y.get('why', '')
    if mode != 'elevenlabs': return f'the voice is "{mode}", not the real one'
    if any(x['ep'] == n for x in log): return 'already on YouTube'
    if any(x['date'] == today for x in log): return 'one Short is already up today'
    if any(x['at'].startswith(today) for x in load(ROOT / 'state' / 'long.json', {'log': []})['log']) or any(q.get('approved') is True and q['date'] == today for q in load(ROOT / 'long' / 'queue.json', [])): return 'a long video goes up today'
    a = words(ep)
    for x in log[-30:]:
        f = ROOT / 'episodes' / f"ep-{x['ep']:03d}.json"
        if not f.exists(): continue
        b = words(json.loads(f.read_text())); h, s = like(a[:12], b[:12]), like(a, b)
        if h >= SAME_HOOK: return f"opens like episode {x['ep']} ({h:.2f})"
        if s >= SAME_SCRIPT: return f"too close to episode {x['ep']} ({s:.2f})"
    return None


def note(n):
    log = load(LOG, []); log.append({'ep': n, 'date': datetime.now(IST).strftime('%Y-%m-%d')}); LOG.write_text(json.dumps(log, indent=1) + '\n')
