# Chess Shorts: automatic daily chess videos

Twice a day, with runs starting at **9:00 AM and 6:00 PM IST** (posts land about 30–45 minutes later), GitHub Actions:
1. takes the next episode (`episodes/ep-XXX.json`),
2. makes the Hinglish voice: **ElevenLabs** with exact word timings if the key is set, otherwise a **free** Hindi voice (Kokoro),
3. renders a 1080×1920 stick-figure chess short (board scenes, comedy scenes, word-timed captions, sound effects and music, all drawn in code),
4. uploads it to **Google Drive → "Chess Shorts - Ready to post"**,
5. **AutoReel** sees the new file and posts it to **Instagram** (every reel) and **YouTube** (one reviewed Short a day),
6. marks the episode done in `state/progress.json`.

If anything fails (no episode file, an illegal chess move, an ElevenLabs error, wrong audio length, a render error), nothing is uploaded and GitHub emails you.

This works the same way as the ai-100-days pipeline, so the same Google and Zapier setup applies. It is a separate repo with its own secrets and its own Drive folder.

## One-time setup

### 1. Secrets
Repo → **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Value | Needed for |
|---|---|---|
| `ELEVENLABS_API_KEY` | your ElevenLabs API key | the good voice (without it the free voice is used) |
| `ELEVENLABS_VOICE_ID` | the voice ID (ElevenLabs → Voices → My voices → ⋯ → Copy voice ID) | the good voice |
| `GOOGLE_CLIENT_ID` | same values as in ai-100-days | uploading |
| `GOOGLE_CLIENT_SECRET` | same values as in ai-100-days | uploading |
| `GOOGLE_REFRESH_TOKEN` | same values as in ai-100-days | uploading |

The Google OAuth app only sees files and folders it creates. It makes the folders **"Chess Shorts - Ready to post"** and **"Chess Shorts - Thumbnails"** on its first upload.

### 2. First test (nothing gets posted)
Repo → **Actions → Daily chess short → Run workflow**, leave *Upload* **off**, voice **free**.
Download the `renders-…` artifact and watch `ep-001.mp4` and `ep-001-sheet.jpg`.
Then run it once with *Upload* **on**: the Drive folder appears with the video in it.

### 3. Zapier (posting)
New Zap: **Google Drive · New File in Folder** (folder: *Chess Shorts - Ready to post*) → **YouTube · Upload Video**
- Video: the file · Title: file *Name* · Description: file *Description* · Privacy: start with **Private** or **Unlisted** until you trust it, then **Public**.

Second Zap, same trigger → **Instagram for Business · Publish Video/Reel** (Instagram must be a Business or Creator account linked to a Facebook Page).

Zapier's free plan (100 tasks/month) covers one video a day on YouTube + Instagram.

## Making episodes
One file per video: `episodes/ep-001.json`, `ep-002.json`, … See **[episodes/EPISODE_GUIDE.md](episodes/EPISODE_GUIDE.md)** for the format, the scene types and the script style.
The daily run stops with an email (posting nothing) when the next episode file is missing, so keep a few ready.

Local test (needs Node 22, ffmpeg, Chrome, Python 3.10+):
```bash
pip install -r requirements.txt
(cd engine && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install)
CHROME=/path/to/chrome python pipeline/run_episode.py --ep 1 --voice free --no-upload
```

## Useful controls
- Skip / redo an episode: edit `next_ep` in `state/progress.json`.
- Change the post time: edit the `cron` line in `.github/workflows/daily.yml` (UTC).
- Pause: Actions → Daily chess short → ⋯ → Disable workflow.
- Voice speed: `"speed": 1.1` in an episode file (ElevenLabs default 1.08), `"free_speed"` for the free voice.

## Credits
The drawing engine comes from the stick-figure animation skill (Poppins and Lora fonts, OFL licensed). All sounds and music are synthesised in code.
Chess piece shapes by Colin M.L. Burnett (Wikimedia Commons), used under his open licences.
