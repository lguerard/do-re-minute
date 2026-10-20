<p align="center"><img src="assets/logo.svg" alt="Do Ré Minute — la croche pressée" width="120"></p>

# Do Ré Minute 🎵

Une appli façon Duolingo pour apprendre la musique en s'amusant : des séances de ~5 minutes, sans prise de tête (solfège, guitare, rythme, oreille). Sa mascotte : une **croche pressée**.

Appli Android (Capacitor) et web, **un seul code**. Interface en français, mobile-first, tous les sons sont générés (Web Audio, aucun fichier audio).

## But

Faire pratiquer un peu de musique chaque jour : XP ✨, série de jours 🔥, cœurs ❤️ et petite mascotte pour garder la motivation.

## Prérequis

- Node.js 22+
- Pour l'APK en local : JDK 21 et le SDK Android (sinon, c'est le workflow GitHub Actions qui le construit)

## Entrée / sortie

- **Entrée** : les taps/clics de l'utilisateur (réponses aux exercices, taps de rythme) et les leçons JSON de `lessons/`.
- **Sortie** : écran, sons synthétisés, vibrations ; la progression (XP, série, cœurs, leçons faites) est stockée dans `localStorage`.

## Commandes

```bash
npm ci
npm run dev          # serveur de dev Vite
npm run build        # vérification TypeScript + build dans dist/
npx cap sync android # copie dist/ dans le projet Android
npm run test:e2e     # Playwright : accueil + toutes les leçons (après npm run build)
```

Le test e2e utilise Chromium ; indique son chemin avec `CHROMIUM_PATH` si besoin.

## Architecture

```
lessons/*.json     leçons déclaratives (triées par nom de fichier)
src/types.ts       types des leçons et exercices (qcm, ear, tapnote, rhythm)
src/lessons.ts     charge tous les JSON de lessons/ (import.meta.glob)
src/session.ts     moteur de séance : file d'exercices, cœurs, XP, écran de fin
src/home.ts        écran d'accueil : chemin des leçons, stats
src/staff.ts       génère la portée SVG (clé de sol / fa, lignes supplémentaires)
src/audio.ts       synthé Web Audio, métronome, effets sonores
src/store.ts       progression dans localStorage (try/catch partout)
src/mascot.ts      la croche pressée en SVG
android/           projet Capacitor versionné
.github/workflows  android.yml (APK sur tag v*) et pages.yml (version web)
```

Une leçon est un fichier JSON `{ id, title, emoji, unit, exercises: [...] }`. Les erreurs sont rejouées en fin de séance. Ajouter une leçon = ajouter un fichier dans `lessons/`.

## Releases

Un tag `v*` déclenche le build de l'APK (signé si les secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` existent, sinon APK debug) attaché à la Release GitHub. La version web est publiée sur GitHub Pages à chaque push sur `main`.
