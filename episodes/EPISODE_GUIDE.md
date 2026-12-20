# Writing an episode

## Script style (what makes this channel)
- **Tone:** teasing a friend, "hero in front of your friends". Desi situations (shaadi buffet, papa before results, mohalla aunties, rishtas).
- **Gen Z words: 2–3 per script, maximum.** More than that feels like trying too hard. Use them where they hit hardest (e.g. "aura farming" in the hook, paid off at the end).
- **Real chess only.** Every move must be correct. The pipeline checks every move with python-chess and refuses an illegal one.
- **Open on the board.** The first scene is always a chessboard, so viewers know in one second that this is chess.
- **Balance:** a full board for every move, comedy scenes between moves, and a small corner board (`mini`) in at most 1–2 comedy scenes.
- **A twist near the end** (the defence that beats the trick), then a payoff joke.
- **Follow line: callback to this video's main joke**, not the same line every time. Examples:
  - aura joke → "Aur aisi aur chaalon ke liye, abhi follow kar... warna agli baar teri aura minus hogi."
  - friend joke → "Follow kar le bhai, kyunki tera dost bhi ye video dekh raha hai."
  - plain tips → "Roz aisi chess tricks ke liye, abhi follow karo."
  - blunder video → "Follow kar, warna agla blunder tera hoga."
- Avoid self-harm jokes (platforms push those down).
- About 60 s: 15–17 short lines.

## File format (`ep-XXX.json`)
```json
{
  "id": 2,
  "topic": "short name for the log",
  "post": { "title": "YouTube / Instagram title", "description": "…", "tags": ["chess", "…"] },
  "moves": ["e2e4", "e7e5", "…"],
  "lines": [
    { "text": "Roman Hinglish: the captions and timing use this",
      "tts": "Devanagari + English words in Latin: what ElevenLabs reads",
      "tts_free": "optional: all-Devanagari version for the free voice (English words spelled in Hindi)",
      "scenes": [ { "type": "board_intro", "title": "4 MOVE TRICK" } ] }
  ]
}
```
- `moves` are UCI (from-square + to-square, e.g. `e2e4`, castling `e1g1`, promotion `e7e8q`).
- A scene starts at its line, or at `"from": "<roman word>"` in that line, and lasts until the next scene starts.
- Timed params (`land`, `at`, `stampAt`, `bubbleAt`, `smileAt`, `tapAt`) take a roman word from the same line (the moment it is spoken) or a fraction of the scene (0–1).
- Optional top-level: `speed` (ElevenLabs tempo, default 1.08), `free_voice` (default `hm_omega`), `free_speed` (default 1.25), `voice_settings`.

## Scene types
| type | what it shows | params |
|---|---|---|
| `board_intro` | pieces drop onto the board under a gold title | `title`, `ply` |
| `board_move` | one move on a full board | `ply` (plays `moves[ply]`) or `uci` + `base` (a side-line from position `base`), `title`, `land`, `shake`, `hl` [[square, green/red/gold/blue, optional word]], `fx` |
| `table_hook` | hero at a chess table, gold aura, friends watching | `ply` |
| `aunties` | three aunties walk in with mithai boxes | — |
| `crush_mummy` | crush's mummy with a heart bubble, hero blushing | `bubbleAt` |
| `buffet` | hero sneaking food at a shaadi buffet + stamp | `stamp`, `stampAt` |
| `weak_point` | crosshair on a character's forehead | `who`, `label` |
| `papa_result` | nervous smile in front of papa, calendar | `smileAt`, `calendar` ["RESULT", "KAL"] |
| `thought` | a character thinking about a piece + stamp | `who`, `piece`, `white`, `stamp`, `stampAt` |
| `cooked` | a character in a cooking pot over fire | `who` |
| `look_life` | looks down at the board → at you → up at the sky | `who`, `ply`, `beats` |
| `counter` | big number counting to a value | `label`, `value`, `who` |
| `react` | close-up reaction with a burst | `who`, `eyes`, `mouth`, `label`, `bg`, `burst` |
| `bigword` | a big word slams in | `text`, `sub`, `bg` |
| `warmup` | hero stretching, friends unimpressed | — |
| `follow` | end card: hero points at you, FOLLOW button gets tapped | `button`, `sub`, `tapAt` |

`fx` on `board_move`: `scope` {at} · `laser` {to, at} · `line` {from, to, at} · `mate` {king, at} · `stamp` {text, at, color: gold|red}.
`who`: `hero` (green), `dost` (red), `extra` (purple). Any comedy scene takes `mini`: {ply, label, corner: tl|tr, hl}.

Faces: eyes `normal wide happy half smug squint spiral x`, mouths `smile grin teeth o flat frown smirk`.
