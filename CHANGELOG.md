# Changelog

## v0.2.0
- 🐛 APK : le workflow Android plantait (paquet « tools » obsolète dans setup-android, puis `versionCode (x).toInteger()` mal lu par Groovy) ; l'APK debug se construit désormais, aussi à la main (*Run workflow*)
- 👷 Workflow CI : build + tests e2e à chaque push sur `dev` et `main` ; Pages ne tourne que si `PAGES_ENABLED` est défini
- ✨ Onglets Leçons / Progrès / Badges / Amis
- ✨ Niveaux, objectif du jour (30 XP), graphique des 7 derniers jours, statistiques (précision, meilleure série, leçons sans faute)
- ✨ 21 badges déclarés dans `data/badges.json`, annoncés en fin de séance
- ✨ Défi du jour (+20 XP) tiré de `data/challenges.json`
- ✨ Amis sans serveur : pseudo, code ami à partager, classement
- ✨ Duel de vitesse clé de sol : 10 notes en 30 s, record perso
- ✨ Combos de bonnes réponses, confettis, lunettes de soleil pour la mascotte dès 7 jours de série
- ✨ Vibrations natives (Haptics) et rappel quotidien programmable (notification locale, appli Android)

## v0.1.0
- ✨ Projet Vite + TypeScript + Capacitor (Android versionné)
- ✨ Moteur de séance : QCM, tap-the-note, rythme à taper, quiz d'oreille ; erreurs rejouées
- ✨ Accueil, XP, série de jours 🔥, cœurs (1 de regagné toutes les 10 min), mascotte croche pressée
- ✨ Solfège 1 : 3 leçons de lecture en clé de sol avec portée SVG générée
- 👷 Workflows GitHub Actions : APK sur tag `v*` (JDK 21), version web sur GitHub Pages
- ✨ Rythme 1 : leçons noires, blanches, croches (tap en rythme, décompte au métronome Web Audio)
- ✅ Test Playwright : accueil + toutes les leçons sans erreur console
