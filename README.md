# Prof Maths CI – Assistant IA (V1, MVP)

Web app installable (PWA) pour les professeurs de mathématiques du collège (6e–3e) en Côte d'Ivoire.
L'app **ne contient pas d'IA** : elle prépare une demande (prompt) précise, avec le programme officiel de la leçon,
que le professeur colle dans son IA gratuite (Claude, ChatGPT ou Gemini).

## Ce que fait la V1

| Tâche | Ce que l'IA produit |
|---|---|
| Fiche de leçon | Fiche de séance APC : en-tête, habiletés/contenus, situation d'apprentissage, déroulement en 5 colonnes (Présentation / Développement / Évaluation), exercice de maison |
| Situations d'apprentissage | 3 situations ancrées dans la vie ivoirienne + questions d'orientation |
| Exercices différenciés | 3 niveaux (application, consolidation, approfondissement) + corrigé séparé |
| Interrogation ou devoir | IE (sur 10) ou DS 1 h / 2 h (sur 20) : Partie A ressources, Partie B situation d'évaluation, corrigé avec barème, grille critériée CM1/CM2/CM3/CP |
| Sujet type BEPC | Structure de l'examen : Partie A 12,5 pts (numérique 6,25 + géométrie 6,25), Partie B 7,5 pts, corrigé et grille |
| Remédiation | Séance de régulation sur une difficulté constatée : diagnostic, test rapide, activités, organisation en grand groupe |

Le profil « Ma classe » (effectif, durée de séance, ville, matériel) est enregistré sur le téléphone uniquement (localStorage).

## Structure

```
index.html              page unique
css/style.css           styles (mobile d'abord)
js/prompts.js           LES PROMPTS : modifier ici pour améliorer les résultats
js/app.js               interface (formulaires, copie, ouverture des IA, avis WhatsApp)
data/lecons.json        49 leçons 6e–3e : titre, heures, trimestre, thème, habiletés/contenus,
                        extrait du guide d'exécution, exemple officiel de situation, limites du programme
sw.js                   service worker (hors ligne). Changer VERSION à chaque mise à jour.
manifest.webmanifest    installation sur l'écran d'accueil
icons/                  icônes
```

Aucune dépendance, aucun build : ce sont des fichiers statiques.

## Lancer en local

```
cd prof-maths-ci
python3 -m http.server 8080
```
Puis ouvrir http://localhost:8080. Sur un téléphone Android branché : `adb reverse tcp:8080 tcp:8080`,
puis ouvrir http://localhost:8080 dans Chrome (localhost est considéré comme sécurisé : copie et hors ligne fonctionnent).

## À régler avant diffusion

- `js/app.js`, constante `WHATSAPP_NUMERO` : numéro qui reçoit les avis 👍/👎 (vide : WhatsApp demande un contact).
- Hébergement HTTPS (GitHub Pages, Netlify…) : obligatoire pour la copie automatique et le mode hors ligne.

## Sources des données

- Progressions annuelles 2024-2025, Coordination Nationale Disciplinaire de Mathématiques (DPFC) :
  https://dpfc-ci.net/progressions/2024-2025/MATHS%20-%20Progressions%20du%20secondaire%202024-2025.pdf
- Programmes éducatifs et guides d'exécution Mathématiques 6e, 5e, 4e, 3e (CND 09/2023) :
  https://dpfc-ci.net/dpfc/programmes/maths/
- Format de la fiche de leçon APC, moments didactiques, situation d'évaluation et grille critériée :
  module DPFC « Atelier formation des encadreurs pédagogiques – Mathématiques » (2021).
- Structure du sujet BEPC : corrigé proposé du BEPC 2025 (sujetexa.com, source non officielle).

Les textes ont été extraits automatiquement des PDF : **à relire par un enseignant**.
Points connus : quelques exemples de situations sont incomplets (figures absentes du PDF, ex. 5e « Cercles »),
et la progression 2025-2026 n'a pas été trouvée en ligne (la 2024-2025 est utilisée).
