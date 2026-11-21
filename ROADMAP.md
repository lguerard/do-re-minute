# Roadmap

- [x] 0. Setup Vite + TypeScript + Capacitor (android/ versionné) + workflow GitHub Actions APK sur tag `v*` + GitHub Pages
- [x] 1. Moteur de séance (leçons JSON, QCM, tap-the-note, rythme à taper, quiz d'oreille) + accueil + XP, série 🔥, cœurs + mascotte
- [x] 2. Solfège 1 : lire les notes en clé de sol (portée SVG générée)
- [x] 3. Rythme 1 : noires, blanches, croches (tap en rythme, métronome Web Audio)
- [x] 4. Guitare 1 : cordes à vide, frettes, lire une tab
- [x] 5. Oreille 1 : plus aigu / plus grave, intervalles simples (synthé Web Audio)
- [x] 6. Guitare 2 : premiers accords (Em, Am, C, G, D) avec diagrammes
- [x] 7. Solfège 2 : clé de fa, altérations
- [x] 8. Défis quotidiens, badges ; Haptics + notification locale quotidienne « ta séance de 5 min t'attend 🎵 »
- [x] 9. Répétition espacée : rejouer les notes/exercices ratés les jours suivants (« Révision du jour »)
- [x] 10. Amis 2 : défis entre amis (battre le record de duel d'un ami)
- [ ] 10b. Partage du code ami par QR code (scan avec la caméra)
- [x] 11. Boutique de la mascotte : dépenser des « croches » gagnées (chapeaux, couleurs), gel de série
- [x] 12. Rythme 2 : silences, notes pointées, mesures à 3 temps
- [ ] 13. Guitare 3 : changer d'accord en rythme (grattage), petites chansons
- [ ] 14. Synchro en ligne optionnelle des amis (nécessite un serveur : à décider)
- [x] Chaîne APK : workflow réparé (setup-android, versionCode), CI build + e2e sur `dev` et `main`
- [x] Bouton retour Android
- [ ] Release signée : créer la clé et les 4 secrets `ANDROID_KEYSTORE_*` (voir README), puis pousser les tags v0.2.0 à v0.4.0
- [x] Icône Android aux couleurs de la croche
- [ ] Écran de démarrage Android aux couleurs de la croche (aujourd'hui celui de Capacitor)

## Idées fun

- [x] La croche met ses lunettes de soleil dès 7 jours de série 😎 (autres chapeaux : voir item 11)
- [x] Mode « Duel de vitesse » : 10 notes à lire en 30 secondes, record perso
- [x] Duel de vitesse en clé de fa
- [x] Duel de vitesse sur le manche de guitare
- [ ] Sons de récompense différents selon le combo
