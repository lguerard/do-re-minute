<p align="center"><img src="assets/logo.svg" alt="Do Ré Minute — la croche pressée" width="120"></p>

# Do Ré Minute 🎵

Une appli façon Duolingo pour apprendre la musique en s'amusant : des séances de ~5 minutes, sans prise de tête (solfège en clés de sol et de fa, guitare, rythme, oreille). Sa mascotte : une **croche pressée**.

Appli Android (Capacitor) et web, **un seul code**. Interface en français, mobile-first, tous les sons sont générés (Web Audio, aucun fichier audio).

## But

Faire pratiquer un peu de musique chaque jour : XP ✨, niveaux, série de jours 🔥, cœurs ❤️, objectif du jour 🎯, défi du jour ⚔️, badges 🏅, duel de vitesse ⚡, révision des erreurs 🧠, amis et classement 👥, boutique ♪ (tenues de mascotte, gel de série 🧊), et une petite mascotte pour garder la motivation.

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
npm run test:unit    # logique de progression (série, gels, révision, boutique), Node 22.18+
npm run test:e2e     # Playwright : leçons, duel, progrès, badges, amis (après npm run build)
```

Le test e2e utilise Chromium ; indique son chemin avec `CHROMIUM_PATH` si besoin.

## Architecture

```
lessons/*.json     leçons déclaratives (triées par nom de fichier)
data/badges.json   badges : statistique suivie + seuil
data/challenges.json  défis du jour (un tiré chaque jour)
data/duels.json    duels de vitesse (notes, nombre, chrono, déblocage)
data/shop.json     boutique : gel de série, chapeaux, couleurs
src/types.ts       types des leçons et exercices (qcm, ear, tapnote, rhythm, fret)
src/lessons.ts     charge tous les JSON de lessons/ (import.meta.glob)
src/session.ts     moteur de séance : file d'exercices, cœurs, XP, écran de fin
src/router.ts      onglets Leçons / Progrès / Badges / Amis
src/home.ts        écran d'accueil : objectif et défi du jour, duels, chemin des leçons
src/progress.ts    niveau, XP des 7 derniers jours, statistiques, rappel quotidien
src/badges.ts      grille des badges (src/achievements.ts les évalue)
src/friends.ts     pseudo, code ami, classement (src/friendcode.ts encode/décode)
src/challenge.ts   défi du jour
src/duel.ts        duel de vitesse
src/native.ts      Capacitor : Haptics, notification locale quotidienne, bouton retour
src/staff.ts       génère la portée SVG (clé de sol / fa, lignes supplémentaires)
src/guitar.ts      manche de guitare (diagrammes d'accords, cases à toucher) et tablature SVG
src/shop.ts        boutique (♪ croches) ; src/mascot.ts dessine la tenue choisie
src/audio.ts       synthé Web Audio, métronome, effets sonores
src/store.ts       progression dans localStorage (try/catch partout), niveaux, XP par jour,
                   série et gels, file de révision (Leitner), croches
src/mascot.ts      la croche pressée en SVG
android/           projet Capacitor versionné
.github/workflows  ci.yml (build + e2e), android.yml (APK), pages.yml (web)
```

Une leçon est un fichier JSON `{ id, title, emoji, unit, exercises: [...] }`. Les erreurs sont rejouées en fin de séance, puis reviennent dans la « Révision du jour » (1, 3, 7 puis 14 jours plus tard). Ajouter une leçon = ajouter un fichier dans `lessons/`.

## Amis sans serveur

Chaque joueur a un **code ami** (`DRM1-…`, sa progression résumée en base64). On le partage par message ; l'ami le colle dans l'onglet Amis pour l'ajouter au classement. Pour mettre à jour la progression d'un ami, on recolle un code plus récent (même identifiant → mise à jour).

## Releases

Un tag `v*` déclenche le build de l'APK (signé si les secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` existent, sinon APK debug) attaché à la Release GitHub. L'APK peut aussi être construit à la main : Actions → « APK Android » → *Run workflow* (artefact `apk`). Lancé **sur `main`** avec le champ **tag** rempli (ex. `v0.5.0`), le workflow crée ce tag et la Release avec l'APK ; il refuse les autres branches, les tags mal formés et les tags existants. Le champ **commit** (un commit de `main`) recrée un ancien tag ; si ce commit a d'autres fichiers de workflow que `main`, il faut le secret `RELEASE_TOKEN` (jeton personnel *fine-grained* sur ce dépôt : Contents et Workflows en écriture). Les notes de release viennent de git-cliff (`cliff.toml`).

La version web est publiée sur GitHub Pages à chaque push sur `main`, **une fois Pages activé** : Settings → Pages → Source « GitHub Actions », puis créer la variable de dépôt `PAGES_ENABLED` = `true` (Settings → Secrets and variables → Actions → Variables). Sans cela le job est ignoré (le jeton du workflow ne peut pas activer Pages lui-même).

### Clé de signature (une fois)

```bash
keytool -genkeypair -v -keystore release.jks -alias doreminute -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 release.jks   # → secret ANDROID_KEYSTORE_BASE64
```
Garder `release.jks` hors du dépôt : la perdre empêche de publier des mises à jour de l'appli.
