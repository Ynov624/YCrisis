# Crisis Room — JPO Marketing & Communication

Jeu 3D immersif (HTML vanilla + three.js, couleurs et polices Ynov) : le visiteur entre dans une salle de crise de nuit et joue l’agence de communication face à un bad buzz.
On choisit sa crise en cliquant sur un objet, une intro cinématique montre la vidéo virale, puis chaque décision est posée par un collègue (Claire, Hugo, Inès, Malik). La salle, les écrans et la foule dans la rue réagissent à chaque choix ; la fin arrive avec la une du journal.
3 scénarios fictifs (Sephora, McDonald’s, Starbucks) tirés de « Activité JPO », 11 décisions chacun, rebondissements selon les choix et 9 fins par scénario (27 au total).

## Lancer
- Ouvrir `index.html` dans Chrome (aucune dépendance réseau : three.js est dans `vendor/`).
- Ou : `python3 -m http.server` dans ce dossier, puis http://localhost:8000.
- Ajouter `?fast` à l’adresse accélère les temps morts (utile pour tester).
- Clavier : <kbd>A</kbd>–<kbd>D</kbd> pour répondre, <kbd>Entrée</kbd> pour continuer, <kbd>Échap</kbd> pour fermer une fenêtre. « Passer l’intro » coupe la cinématique.

## Fichiers
| Fichier | Rôle |
|---|---|
| `data.js` | **Tout le contenu** : scénarios, questions, explications, publications du fil, événements, fins, lexique |
| `app.js` | Mise en scène et logique : intro, bulles de dialogue, choix, débrief, embranchements, fin, collection en localStorage |
| `world.js` | Le monde 3D : salle de crise, écrans animés (vidéo, fil, hashtag, flash info), rue et foule, caméra cinématique |
| `scene3d.js` | Briques 3D réutilisées par `world.js` (bonhommes, objets des scénarios, piédestaux, étiquettes) |
| `app.css` | Styles propres au projet ; `ynov.css` / `ynov.js` / `assets/` viennent du template YNOV |

## Mécanique
- Chaque réponse a une qualité (`best`, `ok`, `bad`, `worst`) qui modifie la confiance et le bad buzz.
- Certaines réponses posent un drapeau (`censure`, `agressif`, `silence`, `facade`) : la première fois, un **rebondissement** s’insère avec une chance de se rattraper.
- La fin est choisie dans `chooseEnding()` (app.js) : Cas d’école, Procès médiatique, Effet Streisand, Silence qui coûte cher, Ravalement de façade, Boycott, Remontada, Crise maîtrisée, Sortie de crise fragile.
- Les fins découvertes sont gardées dans le navigateur (bouton « Fins » en haut à droite → « Effacer la collection » pour remettre à zéro entre deux visiteurs si besoin).

Les scénarios sont fictifs (mention affichée dans l’app) ; aucun logo de marque n’est utilisé.
