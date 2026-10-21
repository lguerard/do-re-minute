# Conventions

- Interface **en français**, mobile-first, couleurs vives, animations légères (respecter `prefers-reduced-motion`).
- Aucun fichier audio : tous les sons sont générés avec Web Audio (`src/audio.ts`).
- Progression dans `localStorage` ; **toute** lecture/écriture dans un `try/catch` (`src/store.ts`).
- Leçons déclaratives en JSON dans `lessons/` (types dans `src/types.ts`) ; pas de contenu pédagogique en dur dans le code.
- TypeScript strict, pas de framework : DOM direct, un module par responsabilité.
- Une appli qui marche à chaque commit : `npm run build` et `npm run test:e2e` doivent passer.
- Capacitor : `android/` est versionné ; JDK 21 (exigé par Capacitor 8).

## Commits

Format `<type>(<scope>): <icône> <description>`, première ligne < 78 caractères :
feat ✨, fix 🐛, docs 📝, style 💄, refactor ♻️, test ✅, chore 🔧, ci 👷, build 🏗️.

## Branches et releases

Développement sur `dev`, merge (sans réécriture d'historique) dans `main`, puis tag semver : `v0.N.0` pour des nouveautés, `v0.N.M` pour des correctifs. Mettre à jour `CHANGELOG.md` et `ROADMAP.md` à chaque séance.

## Fenêtre d'exécution des séances automatiques

Les séances planifiées ne travaillent que le **samedi, entre 2h00 et 5h00 (Europe/Paris)**.
- Premier geste : `TZ=Europe/Paris date`. Hors de cette fenêtre : ne rien développer, ne rien pousser, une seule ligne d'explication, pas de notification.
- Dans la fenêtre : ne pas commencer de nouvel item après 4h15 ; tout (vérification, merge, tag) doit être fini avant 5h00.
