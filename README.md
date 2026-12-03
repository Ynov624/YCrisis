# Crisis Room — JPO Marketing & Communication

Plateforme interactive (HTML vanilla, style Ynov) : le visiteur joue l’agence de communication face à un bad buzz.
3 scénarios fictifs (Sephora, McDonald’s, Starbucks) tirés de « Activité JPO », 11 décisions chacun, rebondissements selon les choix et 9 fins par scénario (27 au total).

## Lancer
- Ouvrir `index.html` dans Chrome (aucune dépendance réseau : three.js est dans `vendor/`).
- Ou : `python3 -m http.server` dans ce dossier, puis http://localhost:8000.

## Fichiers
| Fichier | Rôle |
|---|---|
| `data.js` | **Tout le contenu** : scénarios, questions, explications, publications du fil, événements, fins, lexique |
| `app.js` | Logique de jeu (jauges, embranchements, choix de la fin, collection en localStorage) |
| `scene3d.js` | Scènes 3D three.js : bonhommes, objets des scénarios, réactions, confettis |
| `app.css` | Styles propres au projet ; `ynov.css` / `ynov.js` / `assets/` viennent du template YNOV |

## Mécanique
- Chaque réponse a une qualité (`best`, `ok`, `bad`, `worst`) qui modifie la confiance et le bad buzz.
- Certaines réponses posent un drapeau (`censure`, `agressif`, `silence`, `facade`) : la première fois, un **rebondissement** s’insère avec une chance de se rattraper.
- La fin est choisie dans `chooseEnding()` (app.js) : Cas d’école, Procès médiatique, Effet Streisand, Silence qui coûte cher, Ravalement de façade, Boycott, Remontada, Crise maîtrisée, Sortie de crise fragile.
- Les fins découvertes sont gardées dans le navigateur (onglet « Fins » → « Effacer la collection » pour remettre à zéro entre deux visiteurs si besoin).

Les scénarios sont fictifs (mention affichée dans l’app) ; aucun logo de marque n’est utilisé.
# YCrisis
