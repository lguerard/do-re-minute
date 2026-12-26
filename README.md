<p align="center"><img src="assets/logo.svg" alt="Do Ré Minute — la croche pressée" width="120"></p>

# Do Ré Minute 🎵

*Français · [English](README.en.md)*

Une appli façon Duolingo pour apprendre la musique en s'amusant : des séances de ~5 minutes, sans prise de tête (solfège en clés de sol et de fa, guitare, rythme, oreille). Sa mascotte : une **croche pressée**.

Appli Android (Capacitor) et web, **un seul code**. Interface en français, mobile-first, tous les sons sont générés (Web Audio, aucun fichier audio).

## But

Un cours complet de solfège (notes, altérations, intervalles, gammes et armures, accords, rythme, lecture, oreille, grands thèmes classiques, puis les styles : blues, rock, pop, jazz, metal, reggae, funk, électro, film, classique par époques, rap et musiques du monde, chanson française, comédie musicale, synthèse sonore) avec énormément de pratique : séries d'exercices générées, Entraînement illimité ciblé sur les points faibles 🏋️ « série parfaite » ⚡ et chrono ⏱️ (records par notion), carte de chaleur des notes, mini-boss de fin d'unité 👾. Un Mémo 📖 rassemble des fiches pour réviser sans exercice, et chaque réponse est expliquée 💡. Pour rester motivé : XP ✨, niveaux, série de jours 🔥, cœurs ❤️, objectif du jour 🎯, défi du jour ⚔️, badges 🏅, duel de vitesse ⚡, révision des erreurs 🧠, coffre de la semaine 🎁, amis (code ou QR code 🔳, ligue de la semaine 🏆, comparaison 📊), boutique ♪ (tenues de mascotte, gel de série 🧊), et une petite mascotte pour garder la motivation.

## Prérequis

- Node.js 22+
- Pour l'APK en local : JDK 21 et le SDK Android (sinon, c'est le workflow GitHub Actions qui le construit)

## Entrée / sortie

- **Entrée** : les taps/clics de l'utilisateur (réponses aux exercices, taps de rythme) et les leçons JSON de `lessons/`.
- **Sortie** : écran, sons synthétisés, vibrations ; la progression (XP, série, cœurs, leçons faites, badges, amis, records) est stockée dans `localStorage`.

## Commandes

```bash
npm ci
npm run dev          # serveur de dev Vite
npm run build        # vérification TypeScript + build dans dist/
npx cap sync android # copie dist/ dans le projet Android
npm run test:unit    # progression, notation des rythmes (taps simulés), théorie, séries générées, Node 22.18+
npm run test:e2e     # Playwright : toutes les leçons, entraînement, calibrage, duel, coffre, QR code (caméra simulée), progrès, badges, amis (après npm run build)
```

Le test e2e utilise Chromium ; indique son chemin avec `CHROMIUM_PATH` si besoin.

## Architecture

```
lessons/*.json     leçons déclaratives (triées par nom de fichier)
data/badges.json   badges : statistique suivie + seuil
data/challenges.json  défis du jour (un tiré chaque jour)
data/duels.json    duels de vitesse (notes, nombre, chrono, déblocage)
data/shop.json     boutique : gel de série, chapeaux, couleurs
data/practice.json notions de l'Entraînement (séries « drill » et déblocage)
data/chords.json   formes d'accords de guitare (grattage en rythme : champ « chords » des exercices de rythme)
src/types.ts       types des leçons et exercices (qcm, ear, tapnote, rhythm, fret, place, info, drill)
src/drill.ts       séries générées : une ligne « drill » du JSON devient 5 à 25 exercices tirés au sort
src/theory.ts      théorie : intervalles, accords, renversements, armures, gammes (orthographe exacte)
src/rhythm.ts      notation des rythmes (tolérance, taps en trop, calibrage de latence)
src/practice.ts    Entraînement illimité : tirage pondéré par les erreurs et la lenteur, stats par note
src/lessons.ts     charge tous les JSON de lessons/ (import.meta.glob)
src/session.ts     moteur de séance : file d'exercices, cœurs, XP, écran de fin
src/router.ts      onglets Leçons / Progrès / Badges / Amis / Boutique
src/home.ts        écran d'accueil : objectif et défi du jour, duels, chemin des leçons
src/progress.ts    niveau, XP des 7 derniers jours, statistiques, rappel quotidien
src/badges.ts      grille des badges (src/achievements.ts les évalue)
src/friends.ts     pseudo, code ami, ligue de la semaine, comparaison (src/friendcode.ts encode/décode)
src/qr.ts          QR code du code ami (qrcode-generator) et scan caméra (jsqr, chargé à la demande)
src/challenge.ts   défi du jour
src/duel.ts        duel de vitesse
src/native.ts      Capacitor : Haptics, rappels quotidiens (notifications locales), bouton retour
src/reminders.ts   planification des rappels (heure choisie, 14 jours d'avance, jour déjà joué sauté)
src/staff.ts       portée SVG : clés de sol, fa, ut, figures, silences, armures, chiffrages, accords
src/glyphs.ts      glyphes SMuFL de la police Bravura (SIL Open Font License 1.1, assets/LICENSE-Bravura.txt)
src/guitar.ts      manche de guitare (diagrammes d'accords, cases à toucher) et tablature SVG
src/shop.ts        boutique (♪ croches : bonus, tenues, couleurs) ; src/mascot.ts dessine la tenue choisie
src/theme.ts       thème clair/sombre/auto, couleur de l'appli, Material You (plugin natif android/…/DynamicColorPlugin.java)
src/audio.ts       synthé Web Audio, métronome, effets sonores
src/store.ts       progression dans localStorage (try/catch partout), niveaux, XP par jour,
                   série et gels (paliers récompensés), file de révision (Leitner), croches, coffre de la semaine
src/mascot.ts      la croche pressée en SVG
android/           projet Capacitor versionné
.github/workflows  ci.yml (build + e2e), android.yml (APK), pages.yml (web)
```

Une leçon est un fichier JSON `{ id, title, emoji, unit, exercises: [...] }`. Un exercice `{ "type": "drill", "kind": "name", "count": 10, "clef": "bass", "range": ["E2", "C4"] }` produit 10 questions variées (formes : `name`, `tap`, `place`, `ear-note`, `interval`, `ear-interval`, `build-interval`, `octave`, `chord`, `ear-chord`, `key`, `scale`, `scale-fix`, `ear-scale`, `enharmonic`, `tonality`, `harmonize`, `rhythm`, `read-rhythm`, `ear-rhythm`, `ear-melody`, `ear-place`, `ear-dictation`, `ear-progression`, `sign`, `cadence`, `degree`, `ear-synth` ; options `key` pour lire avec une armure, `down` pour construire en descendant, `pulse`/`meter` pour le 6/8) ; la pédagogie reste dans le JSON. Les séries d'une leçon sont mélangées sans jamais enchaîner plus de 3 exercices de la même forme. Les thèmes classiques (`work`) sont des œuvres du domaine public transcrites et simplifiées pour l'appli. Les erreurs sont rejouées en fin de séance, puis reviennent dans la « Révision du jour » (1, 3, 7 puis 14 jours plus tard). Chaque exercice peut porter une explication (`explain`) ; sinon elle est calculée (`src/explain.ts`). Les fiches du Mémo sont dans `data/memo.json`. Ajouter une leçon = ajouter un fichier dans `lessons/`.

## Amis sans serveur

Chaque joueur a un **code ami** (`DRM1-…`, sa progression résumée en base64, XP de la semaine compris). On le partage par message ou en **QR code** (🔳, scanné avec 📷 dans l'onglet Amis) ; l'ami l'ajoute au classement. La **ligue de la semaine** ne compte que les codes de la semaine en cours (elle repart de zéro le lundi). Pour mettre à jour la progression d'un ami, on recolle un code plus récent (même identifiant → mise à jour).

## Releases

Un tag `v*` déclenche le build de l'APK (signé si les secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` existent, sinon APK debug) attaché à la Release GitHub. L'APK peut aussi être construit à la main : Actions → « APK Android » → *Run workflow* (artefact `apk`). Lancé **sur `main`** avec le champ **tag** rempli (ex. `v0.5.0`), le workflow crée ce tag et la Release avec l'APK ; il refuse les autres branches, les tags mal formés et les tags existants. Le champ **commit** (un commit de `main`) recrée un ancien tag ; si ce commit a d'autres fichiers de workflow que `main`, il faut le secret `RELEASE_TOKEN` (jeton personnel *fine-grained* sur ce dépôt : Contents et Workflows en écriture). Les notes de release viennent de git-cliff (`cliff.toml`).

La version web est publiée sur GitHub Pages à chaque push sur `main`, **une fois Pages activé** : Settings → Pages → Source « GitHub Actions », puis créer la variable de dépôt `PAGES_ENABLED` = `true` (Settings → Secrets and variables → Actions → Variables). Sans cela le job est ignoré (le jeton du workflow ne peut pas activer Pages lui-même).

### Clé de signature (une fois)

```bash
keytool -genkeypair -v -keystore release.jks -alias doreminute -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 release.jks   # → secret ANDROID_KEYSTORE_BASE64
```
Garder `release.jks` hors du dépôt : la perdre empêche de publier des mises à jour de l'appli.

## Licence

[MIT](LICENSE). La police Bravura garde sa propre licence (SIL Open Font
License 1.1, `assets/LICENSE-Bravura.txt`).
