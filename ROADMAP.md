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
- [x] 10b. Partage du code ami par QR code (scan avec la caméra)
- [x] 10c. Ligue de la semaine et comparaison « Toi vs ami »
- [x] 11. Boutique de la mascotte : dépenser des « croches » gagnées (chapeaux, couleurs), gel de série
- [x] 12. Rythme 2 : silences, notes pointées, mesures à 3 temps
- [x] 13. Guitare 3 : changer d'accord en rythme (grattage), petites chansons
- [x] 13b. Oreille 2 (majeur/mineur, gammes) et Rythme 3 (doubles croches, syncopes)
- [x] 15. Solfège 3 : premières mélodies sur la portée
- [x] 15b. Portée avec vraies figures (durées, silences, chiffrage, armure) — utilisée par les thèmes classiques (v0.9.0)
- [x] 16. Guitare 4 : accords A, E, Dm, barrés faciles (F, Bm), arpèges
- [ ] 14. Synchro en ligne optionnelle des amis (nécessite un serveur : à décider)
- [x] Tag automatique après un CI vert sur main (workflow « Tag automatique ») (v0.16.0)
- [x] Chaîne APK : workflow réparé (setup-android, versionCode), CI build + e2e sur `dev` et `main`
- [x] Bouton retour Android
- [x] Release signée : clé et secrets `ANDROID_KEYSTORE_*` en place, APK release v0.12.3 construit par le workflow « APK Android » (miroir Maven Central de Google contre les erreurs 429)
- [x] Icône 3D et écrans de démarrage Android assortis, mascotte SVG modernisée (sans traits bleus) (v0.14.0)
- [x] Contenu sous la barre d'état Android corrigé, nouveau look (v0.7.0)
- [x] Rappel quotidien à l'heure choisie, vraies notifications Android (v0.7.0)
- [x] Thème clair/sombre/auto, couleur de l'appli et Material You, boutique agrandie (v0.8.0)
- [x] Vraie clé de sol (glyphes SMuFL Bravura), clés de fa et d'ut, figures, armures (v0.9.0)
- [x] Rythme réparé : modèle à écouter, métronome pendant toute la mesure, latence compensée + calibrage, notation tolérante, tutoriel (v0.9.0)
- [ ] Rythme : vérifier sur téléphone (latence réelle Android/Bluetooth, calibrage)
- [ ] Rappel : vérifier sur téléphone (Android 13+ : autorisation des notifications, Android 14+ : « Alarmes et rappels »)

- [x] Mémo : fiches de révision sans exercice, notes jouables (v0.13.0)
- [x] Explication après chaque réponse, juste ou fausse (v0.13.0)
- [x] Design modernisé (clair/sombre, barres translucides, grille 2 colonnes à l'accueil) et correctifs d'identifiants boutique/badges + `--blue-b` (v0.14.0)
- [x] Refonte visuelle et interactive « Le Xylophone » (racks de lames émaillées, lames verticales en séances/duels, Boîte à musique glockenspiel dans le Mémo) (v0.14.0)

## Cours complet de solfège (programme)

Principe : explication très courte (fiche « info »), un exemple, puis **beaucoup** de pratique (séries « drill » générées, 15 à 25 exercices par leçon), un mini-boss 👾 en fin d'unité, et l'Entraînement illimité 🏋️ qui ressort les points faibles (précision et temps de réponse par note).

- [x] Bases renforcées dès le début : ordre des notes, lignes, interlignes, toute la portée, Do central, noires/blanches/rondes, croches, oreille, boss (v0.16.0)
- [x] Variété : jamais plus de 3 exercices de la même forme d'affilée (séries mélangées et intercalées entre les exercices écrits), 15 à 25 exercices par leçon de solfège (v0.10.0)
- [x] Révisions mêlées ★ : toutes les notes, la théorie, l'oreille (v0.10.0)
- [x] Unité Lecture ★ : tonalité d'une mélodie, accompagnement, lecture rythmique, boss (v0.10.0)
- [x] Unité Révision ★★ : renfort des notions les moins pratiquées (clé d'ut, clé de fa, octaves, altérations, signes, degrés et cadences) (v0.15.0)
- [x] Moteur : séries générées en JSON (`drill`), placer une note (▲▼), fiches d'explication, accords sur la portée, Entraînement par notion avec stats par note, mini-boss (v0.9.0)
- **Notes**
  - [x] Clé de sol (lignes, interlignes, bas/haut de portée, toute la portée), clé de fa, Do central, lignes supplémentaires, boss
  - [x] Clé d'ut 3e ligne (lire, toucher, placer), trois clés mélangées (v0.10.0)
  - [x] Octaves : toucher le plus aigu / le plus grave, placer à l'octave (v0.10.0)
  - [x] Duels clé d'ut et « des graves » (clé de fa, lignes supplémentaires) (v0.10.0)
  - [x] Duels d'intervalles et d'armures (v0.10.0)
- **Altérations**
  - [x] Dièse, bémol, bécarre (affichés), tons et demi-tons, armures à dièses et à bémols, ordre des dièses et des bémols
  - [x] Bécarre et armure en contexte (lire et toucher), enharmonies en série générée (v0.10.0)
- **Écarts**
  - [x] Tons et demi-tons, intervalles 2de à octave (lire), qualité (majeur, mineur, juste, augmenté), à l'oreille, boss
  - [x] Construire un intervalle (placer la 2e note), en montant et en descendant, au demi-ton près avec ♭ ♮ ♯, augmentés et diminués en série (v0.10.0)
- **Gammes et tonalités**
  - [x] Gamme majeure, degrés (tonique, dominante, sensible), mineures naturelle/harmonique/mélodique, relatives, cycle des quintes
  - [x] Gamme à corriger (trouver la note fausse), majeures et mineures (v0.10.0)
  - [x] Reconnaître la tonalité d'une mélodie (altérations + note finale, majeur et relatif mineur) (v0.10.0)
  - [x] Placer les notes d'une gamme une à une (avec ♭ ♮ ♯) (v0.10.0)
- **Accords**
  - [x] Triades M/m/dim/aug, renversements, accords de 7e, degrés I-IV-V, cadences (parfaite, plagale, demi), boss
  - [x] Cadences générées (parfaite, plagale, demi, rompue) à l'oreille et sur la portée, noms des degrés (v0.15.0)
  - [x] Accompagner une mélodie : quel accord (I, IV, V, VI) va avec la mesure (v0.10.0)
  - [x] Chiffrages d'accords (C, Am, G7…) et notes en lettres (v0.10.0)
  - [x] Grilles d'accords de 4 mesures à l'oreille (I-IV-V-I, I-V-VI-IV, I-VI-IV-V) (v0.10.0)
- **Rythme**
  - [x] Figures et silences, points, liaisons, mesures 2/4, 3/4, 4/4, 6/8 (théorie), triolets, syncopes, contretemps (théorie + rythmes à taper)
  - [x] Rythmes à taper en 6/8 (métronome à la croche) et en triolets, dictées en 6/8 et en triolets (v0.10.0)
  - [x] Lecture rythmique : la mesure écrite sur la portée, notes colorées juste/faux (v0.10.0)
  - [x] Croches et doubles croches ligaturées (v0.10.0)
  - [x] Portée à une ligne (clé de percussion) pour la lecture rythmique (v0.10.0)
  - [x] Chiffrages 5/4, 7/4, 9/8, 12/8 (v0.15.0)
- **Lecture complète**
  - [x] Nuances, tempo, signes (reprises, point d'orgue, staccato, legato, rit., accel.)
  - [x] Lire notes + rythme ensemble : taper le rythme d'une mélodie écrite (v0.10.0)
  - [x] Signes dessinés sur la portée : nuances, reprises, point d'orgue, staccato, accent, tenuto (v0.10.0)
  - [x] Soufflets (crescendo, decrescendo) et liaisons dessinés (v0.15.0)
- **Oreille**
  - [x] Intervalles, accords M/m/dim/aug, gammes, cadences
  - [x] Dictées de rythmes et de mélodies (choisir la portée entendue)
  - [x] Dictée de notes à placer sur la portée (après le Do de référence) (v0.10.0)
  - [x] Dictée de mélodies note après note (les premières notes écrites, placer la suivante) (v0.10.0)
- **Classiques ★ (domaine public)**
  - [x] 15 thèmes transcrits (Beethoven, Mozart, Bach, Petzold, Brahms, Dvořák, Grieg, Pachelbel, Vivaldi, Bizet, Rossini) : lire, deviner l'œuvre, fausse note, taper le rythme, compléter la mesure, accords (Prélude de Bach, Clair de lune), boss
  - [x] Unité Concert ★★ : Haydn (La Surprise), Mozart (Symphonie n° 40), Offenbach (Galop infernal), Satie (Gymnopédie n° 1), Wagner (chœur nuptial) (v0.10.0)
  - [x] Tchaïkovski (Lac des cygnes), Haendel (Alléluia), Mozart (Sonate K. 545), Beethoven (7e, Allegretto) (v0.15.0)
  - [ ] Plus d'œuvres (Schubert, Saint-Saëns, Debussy, Smetana) après vérification des transcriptions
- **Entraînement**
  - [x] Notions : clé de sol, clé de fa, lignes supplémentaires, altérations, intervalles, accords, armures, rythmes
  - [x] Notions : octaves et clé d'ut, armure/bécarres/enharmonies, construire intervalles et gammes, 6/8 et triolets (v0.10.0)
  - [x] Notions : signes de la partition, degrés et cadences, synthèse (v0.15.0)
  - [x] Mode « série parfaite » ⚡ par notion (la 1re erreur arrête, paliers, record, badges) (v0.10.0)
  - [x] Chrono qui accélère ⏱️ par notion (9 s → 3 s par question), carte de chaleur des notes sur la portée (v0.10.0)

### Répétitions par notion (v0.16.0, `node scripts/repetitions.mjs`)

| Notion | Leçons | Exercices |
|---|---|---|
| Notes clé de sol | 45 | 322 |
| Notes clé de fa | 8 | 93 |
| Notes clé d'ut | 5 | 50 |
| Altérations, armures en contexte | 13 | 66 |
| Octaves | 11 | 52 |
| Tons, demi-tons, intervalles | 34 | 217 |
| Construire des intervalles | 9 | 59 |
| Armures et tonalités | 12 | 87 |
| Gammes et modes | 34 | 211 |
| Accords, renversements, power chords | 33 | 221 |
| Degrés, cadences, accompagnement | 19 | 100 |
| Rythmes à taper | 64 | 330 |
| Dictées (rythme, mélodie, notes) | 58 | 227 |
| Œuvres classiques et époques | 23 | 198 |
| Signes (nuances, articulations, reprises) | 8 | 55 |
| Chiffrages et notes en lettres | 19 | 78 |
| Grilles d'accords (pop, blues, jazz…) | 26 | 111 |
| Autres (théorie écrite, guitare, signes…) | – | 602 |
+ Entraînement illimité (21 notions), série parfaite ⚡, chrono ⏱️, duels, révision du jour.

## Styles de musique (priorité 5)

- [x] Blues : grille de 12 mesures (I-IV-V en 7e), pentatonique mineure et gamme blues, shuffle, morceaux analysés (Johnny B. Goode, Hound Dog, The Thrill Is Gone, Sweet Home Chicago), boss (v0.10.0)
- [x] Rock : power chords, backbeat (batterie sur une ligne), riffs originaux, analyses (Smoke on the Water, You Really Got Me, Back in Black, Seven Nation Army), boss (v0.11.0)
- [x] Pop : I-V-VI-IV et variantes à l'oreille, couplet/refrain/pont, analyses (Let It Be, With or Without You, Stand by Me, Billie Jean, Shape of You, Don't Stop Believin', Someone Like You), boss (v0.11.0)
- [x] Metal : modes phrygien/éolien, triton, galop, double pédale, analyses (Black Sabbath, Enter Sandman, Master of Puppets, Painkiller) (v0.11.0)
- [x] Jazz : accords de 7e des degrés, II-V-I à l'oreille, swing et ride, walking bass, 5/4, analyses (Take Five, So What, Autumn Leaves), boss (v0.11.0)
- [x] Reggae (skank, one drop, No Woman No Cry, Three Little Birds), funk (on the one, syncopes, Superstition), électro (four on the floor, tempos par style, One More Time), musique de film (intervalles et leitmotivs : Les Dents de la mer, Star Wars, Psychose), boss du festival (v0.11.0)
- [x] Classique par époques : baroque, classique, romantique à l'oreille, impressionnisme et gamme par tons (v0.11.0)
- [x] Rap (flow, beat, sample) et musiques du monde (clave 3-2, flamenco, bossa nova, polyrythmies) (v0.12.0)
- [x] Chanson française (airs traditionnels, valse musette, Piaf, Brel, Dassin), comédie musicale (intervalles de Broadway, modulations), synthèse sonore (ondes, attaque, filtre à l'oreille) (v0.15.0)
- [x] Danses : suite baroque (menuet, sarabande, gigue, gavotte) et bal folk (polka, mazurka, scottish, bourrées) (v0.15.0)
- [x] Musique de jeu vidéo : chiptune, Korobeïniki (Tetris), jingles (v0.15.0)
- [x] Musique indienne : sargam, râgas, tâlas (v0.15.0)
- [x] Gospel et soul : Amazing Grace, cadence amen, question-réponse (v0.15.0)
- [x] Musiques celtiques et folk : Greensleeves, reels, jigs, modes (v0.15.0)
- [x] Révision ★★★ des styles (oreille et grooves) (v0.15.0)
- [ ] Suite : chanson des années 60-80, country et folk américain, musiques latines approfondies (salsa, tango)

## Prochaine séance

- Vérifier sur téléphone : rythme (latence Bluetooth), sons de synthé (ondes, attaque, filtre) et soufflets/liaisons sur la portée
- Raccourcir le test e2e (plus de 40 min avec 145 leçons) : jouer les leçons sans rythme en parallèle, ou une leçon de style sur deux en CI
- Plus d'œuvres classiques vérifiées (Schubert, Saint-Saëns, Debussy, Smetana), country et folk américain, tango et salsa

## Idées fun

- [x] La croche met ses lunettes de soleil dès 7 jours de série 😎 (autres chapeaux : voir item 11)
- [x] Mode « Duel de vitesse » : 10 notes à lire en 30 secondes, record perso
- [x] Duel de vitesse en clé de fa
- [x] Duel de vitesse sur le manche de guitare
- [x] Sons de récompense différents selon le combo
- [x] Coffre de la semaine (paliers d'XP → ♪ croches)
- [x] Paliers de série récompensés
- [x] Quête d'équipe entre amis : objectif commun de la semaine (300 XP par musicien), 15 ♪ à la clé (v0.11.0)
- [x] Mascotte animée qui danse au rythme pendant les exercices de rythme
