# Writing an episode

## The standard: episode 4 (approved by the channel owner on 22 Dec 2026: "literally perfect")
Every new episode matches `ep-004.json` as rendered by commit 732c6a9. Do not change these without being asked:
- **Board:** flat classic pieces, thin dark border, no glow, no zoom; brown squares `#b2805b`, light `#edd6b0`.
- **Editing:** board to board stays still; side swipe only to stick figures (or when a side-line ends). One comedy tangent, grey pause, hard cut back on "Khair...".
- **Sound:** wooden tap for a move, double knock for a capture, final loudness -14.5 LUFS, 48 kHz.
- **Voice:** same narrator, `speed` 1.1, slow phrases evened out. About 78 s, 14 lines.
- **Cover:** first frame is the full board with a big title.
Always show a free-voice preview (`--voice free --no-upload`) before spending ElevenLabs credits. Never re-voice single lines.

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
- **One life-story tangent per episode**, right after the main chess moment, triggered by a word in the script ("game se yaad aaya…", "rani se yaad aaya…", "lalach se yaad aaya…"). Spicy and relatable (girlfriend, EMI, shaadi, delivery boy…).
  - Its scene gets `"regret": true` and `"tr": "cut"`, and its line gets `"pause_after": 0.9`: after the punchline the picture goes grey for a beat (regretting life choices).
  - The next line starts with **"Khair..."** and **hard-cuts straight to the chessboard**. Never "wapas chess pe".
  - The line after "Khair..." **bridges the joke's meaning into the chess point** (trapped → the trapped king; losing for a girl → sacrificing the queen; greed → the greedy move).
- Avoid self-harm jokes (platforms push those down).
- About 60–75 s: 13–15 short lines. **Must stay under 90 s** (Instagram Reels limit); the pipeline warns when a video is longer.
- Narrated move order must match the real game move for move (viewers check).

## Pronunciation
Squares (e4, f7…) are spoken as Hindi letters automatically. If the voice says a word wrong, add it to `pipeline/pronounce.json`: the word as written, then how it should sound in Devanagari.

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
| `board_move` | one move on a full board | `ply` (plays `moves[ply]`) or `uci` + `base` (+ optional `pre` moves) for a side-line, `title`, `land`, `shake`, `hl` [[square, green/red/gold/blue, optional word]], `fx` |
| `board_seq` | several moves on one board | `plies` [first, last], `at` [word or fraction per move], `title`, `hl`, `fx` |
| `board_static` | a still position with marks | `ply`, `title`, `marks` [{sq, mark: tick/cross, at}], `arrows`, `hl`, `fx` |
| `table_hook` | hero at a chess table, gold aura, friends watching | `ply` |
| `aunties` | three aunties walk in with mithai boxes | — |
| `crush_mummy` | crush's mummy with a heart bubble, hero blushing | `bubbleAt` |
| `buffet` | hero sneaking food at a shaadi buffet + stamp | `stamp`, `stampAt` |
| `weak_point` | crosshair on a character's forehead | `who`, `label` |
| `papa_result` | nervous smile in front of papa, calendar | `smileAt`, `calendar` ["RESULT", "KAL"] |
| `thought` | a character thinking about a piece + stamp | `who`, `piece`, `white`, `stamp`, `stampAt` |
| `cooked` | a character in a cooking pot over fire | `who` |
| `look_life` | looks down at the board → at you → up at the sky | `who`, `ply`, `beats` |
| `counter` | big number counting to a value | `label`, `value`, `start` (count from), `who` |
| `react` | close-up reaction with a burst | `who`, `eyes`, `mouth`, `label`, `bg`, `burst` |
| `bigword` | a big word slams in | `text`, `sub`, `bg` |
| `warmup` | hero stretching, friends unimpressed | — |
| `maggi` | a 2-minute noodle pot loses a race to the chess clock | `label`, `stampAt` |
| `handover` | hero hands the friend the white pieces | — |
| `flex` | a character flexing, over-confident | `who`, `label` |
| `trophy` | a character holding a piece up like a trophy | `who`, `piece`, `white`, `label` |
| `googling` | a character typing a search on a phone | `who`, `query` |
| `tangent_delivery` | hero catches his girlfriend with a delivery guy | `turnAt` |
| `tangent_emi` | EMI counter on a phone while the girlfriend walks away | `turnAt` |
| `tangent_shaadi` | buffet → heart with a girl → wedding card | `cardAt` |
| `tangent_hotel` | hotel desk, a different "cousin" every weekend, the receptionist's card | `punchAt`, `cardAt`, `card` [2 lines] |
| `tangent_watchman` | 2 AM message on screen, then the watchman at the locked building | `msgAt`, `arriveAt`, `punchAt`, `numAt`, `msg` [2 lines], `num` |
| `tangent_note` | wife asleep, he sneaks out; later an empty bed and a note | `outAt`, `emptyAt`, `noteAt`, `restAt`, `note` [[left, right] x2] |
| `tangent_medical` | medical store, uncle behind the counter, his ex behind him | `exAt`, `sizeAt`, `card` [2 lines] |
| `teen_plate` | wedding, the greedy friend with three plates and an empty envelope (can be the first shot = cover) | `title` [2 lines], `envAt` |
| `table_hisaab` | hero and the greedy friend sit down at the board | `ply`, `plate` (false = no plate) |
| `gaadi_reverse` | the friend reverses towards a wall without looking (can be the cover) | `title` [2 lines] |
| `gaadi_crash` | ...and hits it | `hitAt`, `label` |
| `hook_mehmaan` / `hook_order` / `hook_family` / `hook_5min` / `hook_link` | covers in scenes3.js: friend with a suitcase / big photo, tiny burger / whole family / "nikal gaya" from bed / lottery link | `title` [lines]; `hook_link`: `tapAt` |
| `board_pos` | any position, not from the game (for the short lesson videos; the episode's `moves` can be `[]`) | `fen`, `moves` [uci], `at` [word per move], `title`, `hl`, `fx` |
| `hook_jhooth` / `hook_checks` / `hook_wanted` / `hook_hat` / `hook_message` / `hook_copy` | covers in scenes4.js: growing nose / check messages to the ex / WANTED knight / shooing friends off a bench / half-read message / copying in the exam | `title` [lines]; `hook_checks`: `exAt`; `hook_message`: `replyAt` |
| `tangent_khidki` / `tangent_olx` / `tangent_copy` | window + papa / bed for sale / copied love lines | `jumpAt`, `papaAt`, `endAt` / `runAt`, `doorAt`, `finalAt` / `sendAt`, `replyAt`, `liveAt` |
| `tangent_almaari` | hiding in a wardrobe that is taken | `papaAt`, `hideAt`, `manAt`, `dayAt`, `bedAt` |
| `tangent_parlour` | Pappu pehelwan | `dimAt`, `enterAt` |
| `tangent_honeymoon` | the family in the honeymoon room | `openAt`, `mummyAt` |
| `tangent_padosi` | thrown out at night with the neighbour | `outAt`, `manAt`, `endAt` |
| `tangent_yoga` | husband on the yoga mat | `inAt`, `endAt` |
| `follow` | end card: hero points at you, FOLLOW button gets tapped | `button`, `sub`, `tapAt` |

`fx` on any board scene: `scope` {sq, at} · `laser` {from, to, at} · `line` {from, to, at, color} · `arrow` {from, to, at, color} · `glow` {sq, at} · `mate` {king, at} · `stamp` {text, at, color: gold|red} (stamps land on the title at the top).
Any scene: `"regret": true` (goes grey after its line), `"tr": "cut"` (hard cut into the next scene). Any line: `"pause_after"` seconds of silence.
`who`: `hero` (green), `dost` (red), `extra` (purple), `girl` (pink). Any comedy scene takes `mini`: {ply, label, corner: tl|tr, hl}.

**Board look:** the squares a move left and landed on are always yellow (automatic). A king in check turns red by itself. Use `red` in `hl` only for danger (a king in check, a target) and `gold` for "look here". Pieces glide like on chess.com, with a wooden tap for a move and a double knock for a capture.
**Side:** `"pov": "black"` at the top of an episode when the viewer plays Black.

Faces: eyes `normal wide happy half smug squint spiral x`, mouths `smile grin teeth o flat frown smirk`.
- Phrases the voice reads slower than the rest of the episode are evened out automatically (max x1.18). To keep a line slow on purpose, add `"keep_pace": true` to it.
- **Character voices:** in `tts` (and `tts_free`) write `<watchman>"…"</>` around the words a character says. Names and voices are in `pipeline/voices.json` (reception, watchman, dost, girl). One or two short dialogues per video.
- Vary how the big joke starts ("Ek banda…", "Raat ke do baje…"); use "yaad aaya" only sometimes. Jokes: a story with a twist, never repeated.
- **Transitions:** automatic. Side swipe only from the board to stick figures, and when a side-line (`uci`) ends and the board jumps back to the game. Board to board stays still. Force one with `"tr": "whip"` or `"cut"`.
- **Board look (locked by the channel owner):** flat classic pieces, solid black and white, thin dark border, no glow, no zoom on the board.

- **Test style (ep 7, "half" style):** hook about a person, not chess, with stick figures on the first frame; the voice names only the moves that matter (about 6 squares) and tells one story from start to end; `"notation": [...]` (one entry per move) writes every move small above the board; short ending with the share line.
- **Voice in this style (channel owner, Dec 23):** say which piece does what ("Wo oont se teri rani pe hamla karta hai"), not the square; name a square only for the 3-4 key moves.

## The "raaz" format (main format from ep 20, channel owner, Dec 30)
Ep 18 "Ghode ka raaz" got 1,200+ likes; the 16 videos with a life-story joke averaged about 44. So:
- **30-35 s, one surprising secret the viewer can use in the very next game.** Hook with a small joke, "Raaz ye hai...", proof on the board, one-line recap (`bigword`), share + follow.
- **No separate joke scene.** The fun is one-liners about the chess itself ("Bechare ka GPS hi kho gaya").
- Cover: chess pieces as characters or a poster (`hook_wanted`, `hook_chhupo`, `hook_race`), `title` [2 lines]. Board: `board_pos`; `hl` items are [square, colour, from word, until word].
- 60 s opening videos in the same tone are a later test.
- **Hook pattern (from ep 18):** the first word is a chess piece and the line makes a big claim: "Ghoda chess ka sabse bada dhokebaaz hai. Aur uska ek raaz hai." Talk about chess from the first second.
- **No stick figures.** Covers are posters / news screens with chess pieces, a new idea every time (`poster_laapata`, `poster_news`, `hook_wanted`; next: mugshot, boxing poster). End card: `follow_poster` (`sub`, `tapAt`, `piece`).

## Pronunciation (checked against the real audio, Dec 30)
- The voice says **राज़ as "raj"**: do not use "raaz" in the voice, say "secret" (सीक्रेट). It is fine as text on a poster.
- शर्मा is a surname. "Sharma jaaye" is **शरमा जाए**. एग्जाम, ज्यादा, जरूरी: without the dot. Add new ones to `pipeline/pronounce.json`.
- No gaps inside a phrase: `close_gaps` shortens silences between words that have no punctuation between them. Put a comma or full stop only where a person would really pause.

## Morning and evening lists (Dec 30)
- Every episode has `"slot": "morning"` or `"evening"`; each scheduled run posts the lowest unposted number of its own list. An empty list posts nothing (the run still ends green).
- **Morning** = secrets, puzzles, fights, stories in the ep 20-27 style (approved). Hooks talk about the piece or the game, never the viewer; tone "dekho, bhej do, kar lo".
- **Evening** = must look and sound different from the morning (owner's request); format not chosen yet.
- Do not use `from` as a scene setting: it is reserved for the word where a second scene starts.

## Evening style: "Asli games" (from episode 28)
- One amazing finish from a real, famous game. The board is on screen from the first second; no poster, no separate joke screen.
- The fun sits inside the chess: an everyday comparison in the voice (sale, mummy-papa, samosa) and one-line reactions of the pieces under the caption (`msgs` on `board_pos`).
- `"slot": "evening"`, `"calm": true` (text fades in, no bounce), 28 to 37 seconds, ends with "Ye video us dost ko bhej do, jo ... Aur follow kar lo."
- Replay the whole game with python-chess first and check every mate and every "forced" claim. If a story about the game is not proven, say "kehte hain".
- Used so far: Morphy 1858 (28), Reti 1910 (29), Edward Lasker 1912 (30), Immortal 1851 (31), Evergreen 1852 (32), Marshall 1912 (33).
