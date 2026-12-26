<p align="center"><img src="assets/logo.svg" alt="Do Ré Minute — the hurried quaver" width="120"></p>

# Do Ré Minute 🎵

*[Français](README.md) · English*

A Duolingo-style app to learn music while having fun: ~5-minute sessions, no headaches (reading music in treble and bass clef, guitar, rhythm, ear training). Its mascot: a **hurried quaver** (*croche pressée*).

Android app (Capacitor) and web app from **a single codebase**. The interface is in French and mobile-first; every sound is generated (Web Audio, no audio files).

## Goal

A complete music theory course (notes, accidentals, intervals, scales and key signatures, chords, rhythm, sight-reading, ear training, great classical themes, then styles: blues, rock, pop, jazz, metal, reggae, funk, electro, film, classical eras, rap and world music, French chanson, musical theatre, sound synthesis) with a lot of practice: generated exercise series, unlimited Practice targeting weak spots 🏋️, "perfect streak" ⚡ and timed ⏱️ modes (records per topic), a note heat map, and end-of-unit mini-bosses 👾. A Memo 📖 gathers cards for reviewing without exercises, and every answer is explained 💡. To stay motivated: XP ✨, levels, day streak 🔥, hearts ❤️, daily goal 🎯, daily challenge ⚔️, badges 🏅, speed duel ⚡, mistake review 🧠, weekly chest 🎁, friends (code or QR code 🔳, weekly league 🏆, comparison 📊), a ♪ shop (mascot outfits, streak freeze 🧊), and a little mascot to keep you going.

## Requirements

- Node.js 22+
- To build the APK locally: JDK 21 and the Android SDK (otherwise the GitHub Actions workflow builds it)

## Input / output

- **Input**: the user's taps/clicks (exercise answers, rhythm taps) and the JSON lessons in `lessons/`.
- **Output**: screen, synthesized sounds, vibrations; progress (XP, streak, hearts, completed lessons, badges, friends, records) is stored in `localStorage`.

## Commands

```bash
npm ci
npm run dev          # Vite dev server
npm run build        # TypeScript check + build into dist/
npx cap sync android # copy dist/ into the Android project
npm run test:unit    # progress, rhythm scoring (simulated taps), theory, generated series, Node 22.18+
npm run test:e2e     # Playwright: every lesson, practice, calibration, duel, chest, QR code (simulated camera), progress, badges, friends (after npm run build)
```

The e2e test uses Chromium; set its path with `CHROMIUM_PATH` if needed.

## Architecture

```
lessons/*.json     declarative lessons (sorted by file name)
data/badges.json   badges: tracked statistic + threshold
data/challenges.json  daily challenges (one drawn each day)
data/duels.json    speed duels (notes, count, timer, unlock)
data/shop.json     shop: streak freeze, hats, colours
data/practice.json Practice topics ("drill" series and unlock)
data/chords.json   guitar chord shapes (strumming in rhythm: "chords" field of rhythm exercises)
src/types.ts       lesson and exercise types (qcm, ear, tapnote, rhythm, fret, place, info, drill)
src/drill.ts       generated series: one "drill" line of JSON becomes 5 to 25 randomly drawn exercises
src/theory.ts      theory: intervals, chords, inversions, key signatures, scales (exact spelling)
src/rhythm.ts      rhythm scoring (tolerance, extra taps, latency calibration)
src/practice.ts    unlimited Practice: draws weighted by mistakes and slowness, per-note stats
src/lessons.ts     loads every JSON file in lessons/ (import.meta.glob)
src/session.ts     session engine: exercise queue, hearts, XP, end screen
src/router.ts      Lessons / Progress / Badges / Friends / Shop tabs
src/home.ts        home screen: daily goal and challenge, duels, lesson path
src/progress.ts    level, XP over the last 7 days, statistics, daily reminder
src/badges.ts      badge grid (src/achievements.ts evaluates them)
src/friends.ts     nickname, friend code, weekly league, comparison (src/friendcode.ts encodes/decodes)
src/qr.ts          friend-code QR code (qrcode-generator) and camera scan (jsqr, loaded on demand)
src/challenge.ts   daily challenge
src/duel.ts        speed duel
src/native.ts      Capacitor: Haptics, daily reminders (local notifications), back button
src/reminders.ts   reminder scheduling (chosen time, 14 days ahead, days already played skipped)
src/staff.ts       SVG staff: treble, bass and C clefs, note values, rests, key signatures, time signatures, chords
src/glyphs.ts      SMuFL glyphs from the Bravura font (SIL Open Font License 1.1, assets/LICENSE-Bravura.txt)
src/guitar.ts      guitar fretboard (chord diagrams, frets to tap) and SVG tablature
src/shop.ts        shop (♪ quavers: bonuses, outfits, colours); src/mascot.ts draws the chosen outfit
src/theme.ts       light/dark/auto theme, app colour, Material You (native plugin android/…/DynamicColorPlugin.java)
src/audio.ts       Web Audio synth, metronome, sound effects
src/store.ts       progress in localStorage (try/catch everywhere), levels, XP per day,
                   streak and freezes (rewarded milestones), review queue (Leitner), quavers, weekly chest
src/mascot.ts      the hurried quaver in SVG
android/           versioned Capacitor project
.github/workflows  ci.yml (build + e2e), android.yml (APK), pages.yml (web)
```

A lesson is a JSON file `{ id, title, emoji, unit, exercises: [...] }`. An exercise `{ "type": "drill", "kind": "name", "count": 10, "clef": "bass", "range": ["E2", "C4"] }` produces 10 varied questions (kinds: `name`, `tap`, `place`, `ear-note`, `interval`, `ear-interval`, `build-interval`, `octave`, `chord`, `ear-chord`, `key`, `scale`, `scale-fix`, `ear-scale`, `enharmonic`, `tonality`, `harmonize`, `rhythm`, `read-rhythm`, `ear-rhythm`, `ear-melody`, `ear-place`, `ear-dictation`, `ear-progression`, `sign`, `cadence`, `degree`, `ear-synth`; options `key` to read with a key signature, `down` to build downwards, `pulse`/`meter` for 6/8); the teaching stays in the JSON. A lesson's series are shuffled without ever chaining more than 3 exercises of the same kind. The classical themes (`work`) are public-domain works transcribed and simplified for the app. Mistakes are replayed at the end of the session, then come back in the "Daily review" (1, 3, 7 then 14 days later). Each exercise can carry an explanation (`explain`); otherwise one is computed (`src/explain.ts`). The Memo cards live in `data/memo.json`. Adding a lesson = adding a file to `lessons/`.

## Friends without a server

Each player has a **friend code** (`DRM1-…`, their progress summarized in base64, this week's XP included). It is shared by message or as a **QR code** (🔳, scanned with 📷 in the Friends tab); the friend adds it to the leaderboard. The **weekly league** only counts codes from the current week (it starts over on Monday). To update a friend's progress, paste a newer code (same identifier → update).

## Releases

A `v*` tag triggers the APK build (signed if the secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` exist, otherwise a debug APK), attached to the GitHub Release. The APK can also be built by hand: Actions → "APK Android" → *Run workflow* (artifact `apk`). Run **on `main`** with the **tag** field filled in (e.g. `v0.5.0`), the workflow creates that tag and the Release with the APK; it refuses other branches, malformed tags and existing tags. The **commit** field (a commit on `main`) recreates an old tag; if that commit has different workflow files from `main`, it needs the `RELEASE_TOKEN` secret (a *fine-grained* personal token on this repository: Contents and Workflows with write access). The release notes come from git-cliff (`cliff.toml`).

The web version is published to GitHub Pages on every push to `main`, **once Pages is enabled**: Settings → Pages → Source "GitHub Actions", then create the repository variable `PAGES_ENABLED` = `true` (Settings → Secrets and variables → Actions → Variables). Without it the job is skipped (the workflow token cannot enable Pages itself).

### Signing key (once)

```bash
keytool -genkeypair -v -keystore release.jks -alias doreminute -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 release.jks   # → ANDROID_KEYSTORE_BASE64 secret
```
Keep `release.jks` out of the repository: losing it prevents publishing app updates.

## License

[MIT](LICENSE). The Bravura font keeps its own license (SIL Open Font
License 1.1, `assets/LICENSE-Bravura.txt`).
