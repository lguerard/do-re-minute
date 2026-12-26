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

Commits au nom de `Laurent Guerard <lguerard@users.noreply.github.com>` (régler `git config user.name/user.email` avant le premier commit), sans aucune mention de Claude : pas de `Co-Authored-By`, pas de `Claude-Session`, pas de « Generated with Claude Code » dans les PR (voir aussi `.claude/settings.json`).

## Branches et releases

Développement sur `dev`, merge (sans réécriture d'historique) dans `main`, puis tag semver : `v0.N.0` pour des nouveautés, `v0.N.M` pour des correctifs.

Le tag n'est plus poussé à la main : le workflow « Tag automatique » (`.github/workflows/tag.yml`) le crée dès que le CI de `main` est vert, à partir de la version de `package.json` (`vX.Y.Z`), en lançant « APK Android » (tag, release, APK). Il ne fait rien si ce tag existe déjà. Pour publier une version : monter la version (`package.json`, `package-lock.json`, `android/app/build.gradle`) et le `CHANGELOG.md` sur `dev`, merger dans `main`, pousser `main`. Une séance automatique ne lance jamais elle-même un workflow de release : elle pousse `main` et indique dans son résumé la version attendue. Les notes de release sont générées par git-cliff avec le `cliff.toml` de `main`.

Mettre à jour `CHANGELOG.md` et `ROADMAP.md` à chaque séance.

## Fenêtre d'exécution des séances automatiques

Les séances planifiées ne travaillent que le **samedi, entre 0h45 et 4h30 (Europe/Paris)**.
- Premier geste : `TZ=Europe/Paris date`. Hors de cette fenêtre : ne rien développer, ne rien pousser, une seule ligne d'explication, pas de notification.
- Dans la fenêtre : ne pas commencer de nouvel item après 3h45 ; tout (vérification, merge, tag) doit être fini avant 4h30.
