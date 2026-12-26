# Changelog

## v0.16.0
- ✨ Les bases, beaucoup plus pratiquées dès le début : 9 nouvelles leçons (179 exercices) — l'ordre des notes (Do Ré Mi… avant/après, ça monte ou ça descend), les lignes puis les interlignes encore et encore, toute la portée, Do central et petites lignes, noires/blanches/rondes, croches à volonté, oreille (comparer à Do, dictées de notes), et un boss « les bases »
- 👷 Tag automatique : quand le CI de `main` est vert et que la version de `package.json` n'a pas encore de tag, le workflow « Tag automatique » lance « APK Android » (tag, release, notes, APK)

## v0.15.0
- ✨ Unité « Révision ★★ · Clés, signes et cadences » 🧩 : 7 leçons (149 exercices) pour renforcer les notions les moins pratiquées — clé d'ut, clé de fa, octaves, dièses/bémols/bécarres, signes de la partition, degrés et cadences — et un boss mêlé ; badge « Sans point faible », loupe de détective en boutique
- ✨ Nouvelles séries générées : cadences à reconnaître (parfaite, plagale, demi-cadence, rompue) à l'oreille ou écrites sur la portée, noms des degrés (tonique… sensible) dans toutes les tonalités, avec explications
- ✨ Portée : soufflets de crescendo/decrescendo et liaisons (legato) dessinés, ajoutés aux séries de signes
- ✨ Entraînement : notions « Signes de la partition », « Degrés et cadences » et « Synthèse »
- ✨ Classiques : Tchaïkovski (Le Lac des cygnes), Haendel (« Alléluia » du Messie), Mozart (Sonate « facile » K. 545), Beethoven (Allegretto de la 7e symphonie) — lire, deviner, fausse note, compléter, taper le rythme (2 leçons, 47 exercices)
- ✨ Styles : unité « Chanson française » 🪗 (Au clair de la lune, Frère Jacques en canon, La Marseillaise ; valse musette ; analyses : La Vie en rose, Les Champs-Élysées et sa basse qui descend, La Foule, La Valse à mille temps ; boss), badge et accordéon en boutique
- ✨ Styles : unité « Comédie musicale » 🎭 (octave, triton et septième des débuts célèbres de Broadway, valses et marches, modulation du dernier refrain, Les Parapluies de Cherbourg ; boss), badge et masques de théâtre
- ✨ Styles : unité « Synthèse sonore » 🎛️ (formes d'onde sinus, triangle, carré, dent de scie, attaque lente ou rapide, filtre ouvert ou fermé, à reconnaître à l'oreille avec un vrai synthé Web Audio ; boss), badge et clavier de synthé
- ✨ Styles : unité « Danses (baroque et bal folk) » 💃 (suite de danses : menuet, sarabande et son 2e temps, gigue en 6/8, gavotte et sa levée ; bal folk : polka, mazurka, scottish, bourrées à 2 et 3 temps ; reconnaître la mesure à l'oreille, taper les rythmes ; boss), badge
- ✨ Styles : unité « Musique de jeu vidéo » 🕹️ (voix des consoles 8 bits, Korobeïniki — la chanson russe de Tetris — à lire, compléter et taper en son carré, jingles de victoire et de game over à l'oreille, boucles ; boss), badge et manette rétro
- ✨ Styles : unité « Musique indienne » 🪷 (sargam Sa Re Ga Ma Pa Dha Ni, bourdon et quinte, râga Bhupali pentatonique ; tâlas tîntâl 16, jhaptâl 10, rûpak 7 temps, sam, tabla ; rythmes à 7 temps ; boss), badge
- ✨ Styles : unité « Gospel et soul » 🙌 (Amazing Grace en pentatonique à lire, compléter et taper ; cadence « amen » ; question-réponse, mains sur 2 et 4, blue notes, 7e de dominante ; Oh Happy Day ; boss), badge
- ✨ Styles : unité « Musiques celtiques et folk » 🍀 (Greensleeves et sa sensible Sol♯, reels, jigs en 6/8, cornemuse et bourdon, modes mixolydien et dorien, bodhrán ; boss), badge et trèfle en boutique
- ✨ Blind tests 🎧 : « Blind test classique » (24 œuvres) et « tous les airs » (classiques, airs traditionnels, Tetris, Amazing Grace, Greensleeves), entrecoupés de dictées
- ✨ Mémo : 3 nouvelles fiches (degrés et cadences, danses et mesures, synthèse sonore) ; soufflet et liaison dessinés dans la fiche des signes
- 🐛 Entraînement : noms lisibles pour les degrés, cadences, signes et réglages de synthé
- ✨ Portée : chiffrages 5/4, 7/4, 9/8 et 12/8 dessinés (nouveaux chiffres Bravura, chiffrages à deux chiffres) ; Take Five en 5/4, tâlas à 7 temps, slip jig en 9/8, gospel en 12/8
- ✨ Les nouvelles notions reviennent dans les révisions mêlées (degrés, cadences, signes, clé d'ut) ; nouvelle « Révision ★★★ · Styles mêlés » (grilles, gammes, timbres, cadences, grooves à 3 temps, 6/8, syncopes)
- 🐛 Le badge « Rien n'est oublié » ne dépend plus de la nouvelle unité Révision ★★

## v0.14.0
- ✨ Refonte visuelle et interactive « Le Xylophone » (bouleau clair & noyer fumé sombre, laiton brossé et thème Émeraude, parcours en racks de lames émaillées avec son glockenspiel Web Audio, lames verticales jouables en séances et duels, pince laiton sur les portées, Boîte à musique interactive dans le Mémo, barre de navigation à icônes SVG)
- 💄 Nouvelle icône 3D (la croche sans les traits bleus), favicon et écrans de démarrage Android assortis, mascotte SVG modernisée (`src/mascot.ts`, `scripts/android-icons.py`)
- 💄 Design modernisé en clair et sombre : surfaces douces, barres fixes translucides, raccourcis Mémo et Entraînement en 2 colonnes à l'accueil, tiroir d'explication encadré, portées papier ivoire
- 🐛 Identifiants uniques dans `data/shop.json` (`casque-dj` « Platine de DJ ») et `data/badges.json` (`parfaite-30` « Infaillible »), variable CSS `--blue-b` corrigée
- ✅ Tests d'intégrité des données JSON et des variables CSS (`tests/unit.mjs`)

## v0.13.0
- ✨ Mémo 📖 (accueil) : 13 fiches pour réviser sans exercice — notes en clé de sol, de fa et d'ut avec leurs noms sous la portée, lignes supplémentaires, octaves et noms en lettres, durées et silences, mesures, altérations et demi-tons, intervalles (demi-tons), armures et tonalités, gammes et modes, accords et renversements, degrés et grilles, nuances, tempo et signes ; on touche une note pour l'entendre (contenu dans `data/memo.json`)
- ✨ Chaque exercice explique la réponse, juste ou fausse 💡 : position de la note sur la portée (« Mi : 1re ligne en clé de sol »), notes comptées et demi-tons d'un intervalle, tierces d'un accord, truc pour lire une armure, recette de la gamme, figures et somme d'un rythme, position sur le manche… (calculé par `src/explain.ts`), et une explication écrite pour chacun des exercices rédigés à la main (champ `explain` des leçons)
- 🐛 « 1 notion » au singulier sur le bouton Entraînement

## v0.12.3
- 👷 APK Android : Maven Central renvoyait 429 (Too Many Requests) aux runners GitHub et faisait échouer la construction ; Gradle passe maintenant par le miroir officiel de Google (script d'init `.github/gradle/maven-mirror.gradle`), avec cache Gradle et jusqu'à 3 essais

## v0.12.2
- 🐛 Gammes générées : plus de double dièse impossible à dessiner (gamme par tons de Mi) qui bloquait le boss « tournée mondiale » ; la tonique est tirée parmi celles qui s'écrivent
- ✅ Test : toutes les notes générées de toutes les leçons s'écrivent sur la portée (20 tirages)

## v0.12.1
- 💄 Quête d'équipe : compteur et bouton « Récupérer » sur leur propre ligne

## v0.12.0
- ✨ Styles : unité « Rap et musiques du monde » 🌍 (flow en doubles croches, beat sur une ligne, sample — Rapper's Delight ; clave 3-2 à taper, cadence andalouse du flamenco, bossa nova, 3 contre 2, boss de la tournée mondiale), badge Globe-trotteur·se, djembé en boutique

## v0.11.0
- ✨ Quête d'équipe 🤝 dans l'onglet Amis : toute la bande (codes de la semaine) vise 300 XP par musicien, 15 ♪ à récupérer une fois par semaine
- ✨ Styles : unité « Le rock » 🤘 (power chords à lire et à reconnaître, backbeat et batterie sur une ligne, riffs originaux à lire et taper, analyses : Smoke on the Water, You Really Got Me, Back in Black, Seven Nation Army, boss)
- ✨ Styles : unité « La pop » 🎤 (I-V-VI-IV et variantes à l'oreille, accompagnement, couplet/refrain/pont, tempo, analyses : Let It Be, With or Without You, Stand by Me, Billie Jean, Shape of You, Don't Stop Believin', Someone Like You, boss)
- ✨ Styles : unité « Le jazz » 🎺 (accords de 7e des degrés Cmaj7, Dm7, G7…, II-V-I à l'oreille, swing, ride et walking bass, rythmes à 5 temps, analyses : Take Five, So What, Autumn Leaves, boss)
- ✨ Styles : unités « Le metal » 🔥 (modes phrygien et éolien, triton, galop, double pédale, analyses : Black Sabbath, Enter Sandman, Master of Puppets, Painkiller), « Reggae et funk » 🕺 (skank, one drop, on the one, syncopes, analyses : No Woman No Cry, Three Little Birds, Superstition), « Électro et film » 🎬 (four on the floor, tempos par style, One More Time, intervalles et leitmotivs : Les Dents de la mer, Star Wars, Psychose, boss du festival)
- ✨ Styles : unité « Le classique par époques » 🏛️ (baroque, classique, romantique à reconnaître à l'oreille sur les thèmes de l'appli, Debussy et la gamme par tons)
- ✨ Modes dorien, phrygien, lydien, mixolydien et gamme par tons dans la théorie ; notion d'entraînement « Styles »
- ✨ Power chords (E5, A5…) et accords demi-diminués dans la théorie, notion d'entraînement « Jazz », notion d'entraînement « Rock et pop », 6 badges, guitare électrique, micro, trompette, casque de DJ et clap de cinéma en boutique

## v0.10.0
- ✨ Premier style : unité « Le blues » 🎷 (grille de 12 mesures en accords de 7e à l'oreille, pentatonique mineure et gamme blues, shuffle à taper, analyse de morceaux célèbres : Chuck Berry, Elvis Presley, B.B. King, Robert Johnson, riff original de boogie, boss), notion d'entraînement, badge, saxophone en boutique
- ✨ Nouvelles formes d'exercices générés : construire un intervalle (placer la 2e note, en montant ou en descendant), octaves (toucher le plus aigu / le plus grave), gamme à corriger (trouver la fausse note), enharmonies (Do♯ = Ré♭), notes à lire avec une armure et des bécarres (lire et toucher)
- ✨ Rythme : 6/8 avec métronome à la croche et chiffrage affiché, triolets (à taper, à reconnaître, « 3 » dessiné sur la portée)
- ✨ 24 nouvelles leçons : Clés ★ (octaves, clé d'ut, trois clés), Altérations ★ (armure et bécarre, enharmonies), Construire ★ (intervalles montants et descendants, au demi-ton près, augmentés et diminués, gammes à corriger et pas à pas, boss), Rythme 5 (6/8, triolets), Révision ★ (notes, théorie, oreille mélangées), Lecture ★ (tonalité, accompagnement, lecture rythmique, chiffrages, grilles), Concert ★★ (Haydn, Mozart, Offenbach, Satie, Wagner)
- ✨ Plus de pratique et plus de variété : 40 leçons enrichies (tons et demi-tons, armures, cycle des quintes, renversements, 7e, cadences, rythmes 1 à 4, oreille, classiques…), jamais plus de 3 exercices de la même forme d'affilée
- ✨ Unité Lecture ★ : trouver la tonalité d'une mélodie, choisir l'accord qui l'accompagne (I, IV, V, VI), lire et taper le rythme d'une mesure écrite sur la portée, boss
- ✨ Dictée de notes : on entend Do puis une note, on la place sur la portée
- ✨ Placer une note altérée avec ♭ ♮ ♯ : intervalles au demi-ton près (tierce majeure, quinte juste…), gammes construites note par note
- ✨ Chiffrages anglo-saxons : notes en lettres (C, D, E…) et accords (C, Am, G7)
- ✨ Signes dessinés sur la portée (glyphes Bravura) : nuances pp à ff, staccato, accent, tenuto, point d'orgue, reprises
- ✨ Entraînement : 5 nouvelles notions, mode « série parfaite » ⚡ (la 1re erreur arrête, paliers 10/20/30, record par notion), chrono qui accélère ⏱️ (9 s → 3 s par question), carte de chaleur des notes sur la portée
- ✨ 4 duels : clé d'ut, « des graves » (clé de fa et lignes supplémentaires), intervalles, armures
- ✨ Grilles d'accords à l'oreille (I-IV-V-I, I-V-VI-IV…), dictée de mélodies note après note, lecture rythmique sur une ligne (clé de percussion)
- 🏅 9 badges (nouvelles unités, séries parfaites de 10 et 30), 2 articles de boutique (clé d'or, bateau du 6/8)
- 💄 Portée : croches et doubles croches ligaturées par temps (par noire pointée en 6/8), triolets avec leur « 3 »
- 🐛 Notes en vert/rouge bien visibles sur la portée claire du thème sombre ; notion « Lignes supplémentaires » débloquée au bon moment
- ✅ Tests : nouvelles formes, enharmonies, 6/8 et triolets, variété des leçons, notions d'entraînement, série parfaite (e2e)

## v0.9.0
- 🐛 Vraie clé de sol : glyphes SMuFL de la police Bravura (SIL OFL 1.1), spirale autour de la ligne du Sol ; clés de fa et d'ut, têtes, hampes, crochets, silences, points, armures et chiffrages dessinés proprement
- 🐛 Rythme réparé : bouton « 🔊 Écouter le rythme », métronome audible et visuel pendant toute la mesure, clics calés sur l'horloge audio, latence Android/Bluetooth compensée, calibrage dans Progrès, notation tolérante (≈ 1 erreur sur 5), retour note par note (✓, tôt, tard, ✗), tutoriel au premier exercice, plus de zoom sur le bouton TAP
- ✨ Exercices générés en JSON (`drill`) : séries variées de notes, intervalles, accords, armures, gammes, rythmes ; leçons existantes enrichies (15 à 20 exercices)
- ✨ Nouveaux exercices : placer une note (▲▼), fiches d'explication, trouver la fausse note, compléter la mesure, deviner l'œuvre
- ✨ Entraînement illimité 🏋️ par notion (8 notions), précision et temps de réponse par note, tirage qui insiste sur les points faibles, bilan de séance
- ✨ 30 nouvelles leçons : Solfège 4 (lecture rapide, boss), Tons et intervalles, Armures et gammes (cycle des quintes, relatives), Accords (triades, renversements, 7e, degrés, cadences), Rythme 4 (figures, mesures, nuances et signes), Classiques ★ (15 thèmes du domaine public)
- 🏅 9 badges (unités, entraînement, boss), défi du jour « Entraînement », 3 articles de boutique (perruque de Mozart, baguette, violon)
- ✅ Tests : taps simulés (latence, taps en trop, double tap), théorie musicale, séries générées, entraînement et calibrage dans le parcours e2e

## v0.8.0
- ✨ Thème clair, sombre ou automatique (comme le téléphone), dans Progrès → Apparence ; barre d'état assortie
- ✨ Couleur de l'appli au choix (boutons, chemin, onglet actif) : Vert, Océan, Lavande, Mandarine, Framboise, Lagon, Indigo, Or, et **Material You** (couleurs du téléphone, Android 12+, plugin natif `DynamicColor`)
- ✨ Boutique agrandie : recharge de cœurs, Double XP 15 min (cumulable), 5 chapeaux et 4 couleurs de croche en plus, 9 couleurs d'appli
- ✅ Tests : achats (cœurs, double XP), thème sombre et couleur d'appli dans le parcours e2e

## v0.7.0
- 🐛 Android : l'appli ne passe plus sous la barre d'état (marges système de Capacitor SystemBars, bande fixe en haut, icônes sombres)
- 💄 Nouveau look : police Nunito embarquée, fond blanc, cartes à bordure, boutons « 3D », chemin de leçons en pastilles rondes avec « COMMENCER », bandeaux d'unité colorés, barre du haut fixe, duels en rangée défilante
- ✨ Rappel quotidien à l'heure de son choix (interrupteur + heure libre dans Progrès) : vraies notifications Android programmées 14 jours d'avance, sautées si on a déjà joué, message qui parle de la série, heure exacte si « Alarmes et rappels » est autorisé, bouton de test, petite icône de croche
- ✅ Tests : planification des rappels, reprise de l'ancien réglage, rappel dans le parcours e2e

## v0.6.0
- ✨ Guitare 4 : accords A, E, Dm, premiers barrés (F, Bm), arpèges à reconnaître, suite pop Am-F-C-G
- ✨ Solfège 3 : premières mélodies à lire sur la portée (Frère Jacques, Au clair de la lune, l'Hymne à la joie)
- 💄 La mascotte danse sur les temps pendant les exercices de rythme
- 🏅 2 nouveaux badges : Solfège 3, Guitare 4

## v0.5.0
- ✨ Guitare 3 : gratter les accords en rythme (bouton 🎸 GRATTE, accords de `data/chords.json`), petites chansons (Au clair de la lune, feu de camp, valse)
- ✨ Oreille 2 : majeur ou mineur, gammes justes ou fausses
- ✨ Rythme 3 : doubles croches, croche pointée, syncopes et contretemps
- ✨ Coffre de la semaine 🎁 : 3 paliers d'XP depuis lundi (100, 250, 500) qui rapportent des ♪ croches ; signalé à l'accueil
- ✨ Ligue de la semaine entre amis 🏆 (le code ami contient l'XP de la semaine) et classement depuis le début
- ✨ Comparaison « Toi vs ami » 📊 statistique par statistique
- ✨ Code ami en QR code 🔳 et ajout d'un ami en le scannant 📷 (permission caméra Android)
- ✨ Paliers de série (3, 7, 14, 30… jours) récompensés en ♪ croches
- ✨ Sons de bonne réponse qui montent avec le combo (🔥, ⚡, 🚀)
- 🏅 5 nouveaux badges : Guitare 3, Oreille 2, Rythme 3, 1 et 9 coffres
- 👷 Actions GitHub en v5 (Node 24) : checkout, setup-node, setup-java, upload-artifact
- ✅ Tests : coffre, ligue, comparaison, scan de QR code avec une caméra simulée, paliers de série
- 👷 Workflow APK : champ `tag` pour créer tag et Release à la main, seulement sur `main` (champ `commit` pour recréer un ancien tag)
- 🔧 Notes de release générées par git-cliff (`cliff.toml`)

## v0.4.0
- ✨ Rythme 2 : silences (soupir, demi-soupir, demi-pause), notes pointées, valse à 3 temps
- ✨ Duel sur le manche de guitare (notes naturelles des 3 premières cases)
- ✨ Android : le bouton retour quitte la séance ou l'onglet avant de fermer l'appli (`@capacitor/app`)
- 🏗️ Icône et écran de démarrage Android aux couleurs de la croche pressée (`scripts/android-icons.sh`)
- 🐛 La leçon en cours rebondit sans décaler toute la page
- ✅ Tests e2e : tous les duels, mouvement réduit pour des clics stables

## v0.3.0
- ✨ Révision du jour : les exercices ratés reviennent les jours suivants (boîtes de Leitner : 1, 3, 7, 14 jours)
- ✨ Oreille 1 : aigu ou grave, ça monte ou ça descend, petit pas ou grand saut
- ✨ Guitare 1 : cordes à vide, cases, lire une tab (nouvel exercice « toucher la case » sur un manche SVG)
- ✨ Guitare 2 : accords Em, Am, C, G, D avec diagrammes et son gratté
- ✨ Solfège 2 : clé de fa (lignes, interlignes, Do central), dièses et bémols ; duel clé de fa
- ✨ Amis : le code ami contient le record de duel, bouton ⚔️ pour défier un ami
- ✨ Boutique : ♪ croches gagnées en jouant, chapeaux et couleurs pour la mascotte, gel de série 🧊
- 🐛 Les points de la clé de fa entourent maintenant la ligne du Fa
- ✅ Tests unitaires de la progression (`npm run test:unit`, lancés aussi par la CI)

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
