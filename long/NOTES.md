# Script notes (from Saurabh)

- Use the word "mohre" less in long videos (Jan 2, 2027). Say the piece itself (ghoda, oont, haathi, rani) or "teri team", "fauj", "army".
- Voice: calm, no shouted "checkmate" or counting. Long videos speed 1.09x from the next one (the first was 1.12x). Shorts: their usual pace plus 2.5% (PACE and LIFT in pipeline/run_episode.py). Pauses cut short in both.
- Curiosity: one big question at the start, answered near the end. Every answer (4 to 5 seconds) opens the next question. Something new on the board every 2 seconds. Last line: a question for the comments.
- These notes are for new videos. The first long video (1500-galtiyan) is already uploaded: do not change it.
- Shorts outro (Jan 2, 2027): 3 to 4 seconds at most, no silence after the last word, one line only (no "Aur follow kar lo" after a send-to-a-friend line: the button shows it). Outro graphics fill the screen. full_tts = what was recorded, tts = the part that is used.
- Say "comment karo", never "comment likho".
- Long videos (Jan 2, 2027): no stickman joke scenes, board only. One-line jokes in the voice are fine. Cut to a new frame when the position changes. First a preview with the free voice (`run_long.py preview <slug>`), ElevenLabs only after approval.
- On hold: evening short "worm" (stickman joke first, chappal ending, then promotion to a knight: 8/4NP1k/5B1p/8/6q1/8/6PP/7K w, f8=N#; f8=Q or f8=R loses to Qd1#).
- Music: set its level by what a phone speaker plays (350 Hz up), not by total volume; he could not hear the first tabla version on his phone (Jan 2, 2027).
- Music for all long videos: Groove Grove, 23 dB under the voice measured on the phone band, steady from start to end (long/mix.py).
- Thumbnails: a completely new idea for every video, never the same layout twice (Jan 2, 2027). 3D scene kit in long/thumbs/3d. Shown to Saurabh before the video is approved in queue.json.
- Thumbnails: simple flat 2D with our own pieces; 3D was "too much overkill" (Jan 2, 2027). Ideas in long/thumbs/2d.
- Opening videos (Jan 3, 2027): london-system (white, Friday Jan 8) and kings-indian (black, Sunday Jan 10; board from black's side with unit.flip). Shared helpers in scriptlib.py. One solid joke each in its own lines, easy to take out. Never claim "this opening took me to 1800".
