/*
 * Modèles de prompts — c'est ici que se trouve le « savoir-faire » de l'app.
 * Chaque tâche définit : ses champs de formulaire, et une fonction build()
 * qui assemble le prompt à partir du profil, de la leçon et des réponses.
 * Pour améliorer un prompt, modifier uniquement ce fichier.
 */

const NOM_CLASSE = { '6': '6e', '5': '5e', '4': '4e', '3': '3e' };

function listeMateriel(p) {
  return (p.materiel && p.materiel.length) ? p.materiel.join(', ') : 'tableau et craie uniquement';
}

/* Bloc commun : contexte de la classe + programme officiel de la leçon */
function blocContexte(ctx, { guide = true } = {}) {
  const { profil: p, classe, lecon: l } = ctx;
  const lignes = [
    'CONTEXTE',
    `- Pays : Côte d'Ivoire, enseignement secondaire général, approche par les compétences (APC).`,
    `- Classe : ${NOM_CLASSE[classe]} ; effectif : environ ${p.effectif} élèves ; durée d'une séance : ${p.duree} min.`,
  ];
  if (p.ville) lignes.push(`- Établissement situé à : ${p.ville}.`);
  lignes.push(`- Matériel disponible : ${listeMateriel(p)}.`);
  const seances = Math.max(1, Math.round(l.heures * 60 / p.duree));
  lignes.push(`- ${l.competence} ; thème : « ${l.theme} ».`);
  lignes.push(`- Leçon n°${l.n} : « ${l.titre} » : ${l.heures} h au ${l.trimestre === 1 ? '1er' : l.trimestre + 'e'} trimestre selon la progression officielle (cours, exercices, TD et évaluations compris), soit environ ${seances} séances.`);
  lignes.push('', 'PROGRAMME OFFICIEL DE LA LEÇON (habiletés et contenus, à respecter strictement) :', '"""', l.habiletes_contenus, '"""');
  if (guide && l.guide) {
    lignes.push('', "EXTRAIT DU GUIDE D'EXÉCUTION (contenus, consignes, techniques, supports) :", '"""', l.guide, '"""');
  }
  return lignes.join('\n');
}

/* Limites officielles (« n'est pas au programme »…) des leçons choisies */
function blocInterdits(lecons) {
  const l = lecons.flatMap(x => (x.interdits || []).map(i => `- ${x.titre} : ${i}`));
  return l.length ? ['', 'LIMITES DU PROGRAMME À RESPECTER (guide d\'exécution) :', ...l].join('\n') : '';
}

function regles(classe) {
  return [
    'RÈGLES',
    '1. Reste strictement dans les habiletés et contenus du programme ci-dessus. Rien hors programme. Avant de rédiger, relève dans le guide ce qui « n\'est pas au programme », « ne sera pas traité » ou « n\'est pas exigé », et vérifie qu\'aucune partie de ton document ne l\'enfreint. Fais cette vérification pour toi : ne l\'écris pas dans le document.',
    `2. Contexte ivoirien réaliste (prénoms, villes, francs CFA, marché, vie scolaire), adapté à des élèves de ${NOM_CLASSE[classe]}.`,
    '3. Vérifie chaque calcul, chaque réponse et le sens de chaque question avant de l\'écrire. Choisis des données réalistes qui donnent des résultats simples.',
    '4. Écris les mathématiques sans LaTeX, lisibles une fois copiées dans Word : 3/4, x², √2, ≤, π, AB = 5 cm.',
    '5. Ne me pose pas de questions. Si une information manque, fais un choix raisonnable et signale-le en une ligne à la fin.',
    '6. Français simple et clair. Pas d\'introduction ni de commentaire : donne directement le document, prêt à l\'emploi.',
  ].join('\n');
}

const ROLE = "Tu es un conseiller pédagogique de mathématiques expérimenté de l'enseignement secondaire en Côte d'Ivoire. Tu maîtrises l'approche par les compétences (APC) telle que la DPFC la décrit (situation d'apprentissage, habiletés et contenus, moments didactiques, évaluation critériée).";

const TACHES = [
  {
    id: 'fiche',
    titre: 'Fiche de leçon',
    sousTitre: 'Une séance complète au format APC',
    icone: '📝',
    champs: [
      { id: 'seance', label: 'Séance à préparer (facultatif)', type: 'text', placeholder: 'Ex. : Séance 2 – comparaison de deux fractions' },
      { id: 'prerequis', label: 'Prérequis des élèves (facultatif)', type: 'text', placeholder: 'Ex. : fractions égales, PPCM non vu' },
    ],
    build(ctx, v) {
      const { profil: p } = ctx;
      const seance = v.seance ? `« ${v.seance} »` : 'la 1re séance de la leçon (choisis les habiletés réalistes pour une séance)';
      return [
        ROLE, '', blocContexte(ctx), '',
        'TÂCHE',
        `Rédige la fiche de séance pour ${seance}, au format APC en usage en Côte d'Ivoire.`,
        v.prerequis ? `Prérequis à vérifier : ${v.prerequis}.` : null,
        '',
        'FORMAT ATTENDU',
        '1. En-tête : Classe ; Thème (celui indiqué ci-dessus) ; Leçon ; Séance ; Durée ; Matériel ; Prérequis.',
        '2. Tableau « Habiletés | Contenus » limité à ce qui est visé dans cette séance (repris du programme).',
        "3. Situation d'apprentissage courte (contexte, circonstance, tâche que les élèves décident de réaliser), ancrée en Côte d'Ivoire, en lien direct avec les habiletés de la séance.",
        '4. Déroulement en tableau à 5 colonnes : Moments didactiques et durée | Stratégies pédagogiques | Activités du professeur | Activités des élèves | Trace écrite.',
        '   - Présentation : rappel des prérequis (1 ou 2 questions), présentation de la situation, lecture, questions de compréhension.',
        "   - Développement : activités de recherche (individuelles ou en groupes), mise en commun, validation, puis institutionnalisation. Rédige intégralement dans « Trace écrite » les définitions, propriétés et méthodes, avec des exemples corrigés.",
        '   - Évaluation : 1 ou 2 exercices de fixation avec leurs réponses.',
        `   Les durées doivent totaliser exactement ${p.duree} min.`,
        '5. Exercice de maison (1 exercice) avec un corrigé court.',
        `Tiens compte d'une classe d'environ ${p.effectif} élèves : groupes de 5 à 6 avec un rapporteur, activités faisables avec le seul matériel disponible.`,
        '', regles(ctx.classe),
      ].filter(x => x !== null).join('\n');
    },
  },
  {
    id: 'situation',
    titre: "Situations d'apprentissage",
    sousTitre: '3 propositions ancrées dans la vie ivoirienne',
    icone: '💡',
    champs: [
      { id: 'cible', label: 'Partie de la leçon visée (facultatif)', type: 'text', placeholder: 'Ex. : introduction de la leçon' },
    ],
    build(ctx, v) {
      const { lecon: l, classe } = ctx;
      return [
        ROLE, '', blocContexte(ctx, { guide: false }), '',
        l.situation_exemple ? ['EXEMPLE OFFICIEL DU PROGRAMME (pour le style ; ne le recopie pas) :', '"""', l.situation_exemple, '"""', ''].join('\n') : null,
        'TÂCHE',
        `Propose 3 situations d'apprentissage différentes pour ${v.cible ? '« ' + v.cible + ' »' : "introduire cette leçon"}.`,
        'Chaque situation doit :',
        '- comporter un contexte (lieu, moment), une circonstance (le problème posé) et une tâche que les élèves décident eux-mêmes de réaliser ;',
        `- être réaliste en Côte d'Ivoire et compréhensible par des élèves de ${NOM_CLASSE[classe]} ;`,
        "- tenir en 5 à 8 lignes et pouvoir être écrite au tableau ;",
        '- mener aux habiletés du programme (indique lesquelles).',
        "Après chaque situation, donne : les questions d'orientation à poser aux élèves, et en 3 lignes la résolution attendue.",
        'Termine en indiquant laquelle des 3 tu recommandes, et pourquoi, en une phrase.',
        '', regles(classe),
      ].filter(x => x !== null).join('\n');
    },
  },
  {
    id: 'exercices',
    titre: 'Exercices différenciés',
    sousTitre: '3 niveaux + corrigé séparé',
    icone: '🧮',
    champs: [
      { id: 'cible', label: 'Notions visées (facultatif)', type: 'text', placeholder: 'Ex. : simplifier une fraction, comparer deux fractions' },
      { id: 'nombre', label: "Nombre d'exercices par niveau", type: 'select', options: ['2', '3', '4'], defaut: '3' },
    ],
    build(ctx, v) {
      return [
        ROLE, '', blocContexte(ctx, { guide: false }), '',
        'TÂCHE',
        `Prépare une fiche d'exercices différenciés sur ${v.cible ? '« ' + v.cible + ' »' : "l'ensemble de la leçon"}.`,
        `- Niveau 1 – Application (${v.nombre} exercices) : application directe d'une règle, pour les élèves en difficulté.`,
        `- Niveau 2 – Consolidation (${v.nombre} exercices) : exercices en plusieurs étapes.`,
        `- Niveau 3 – Approfondissement (${v.nombre} exercices) : dont une petite situation-problème contextualisée.`,
        "Pour chaque exercice, indique l'habileté travaillée. Énoncés courts, faciles à recopier au tableau (pas besoin de photocopie).",
        'Termine par le corrigé détaillé de tous les exercices, dans une partie séparée des énoncés.',
        '', regles(ctx.classe),
      ].join('\n');
    },
  },
  {
    id: 'evaluation',
    titre: 'Interrogation ou devoir',
    sousTitre: 'Sujet + barème + grille critériée',
    icone: '✅',
    multiLecons: true,
    champs: [
      { id: 'type', label: "Type d'évaluation", type: 'select', options: ['Interrogation écrite (20 min, sur 10)', 'Devoir surveillé (1 h, sur 20)', 'Devoir surveillé (2 h, sur 20)'], defaut: 'Devoir surveillé (1 h, sur 20)' },
    ],
    build(ctx, v) {
      const ie = v.type.startsWith('Interrogation');
      const lecons = ctx.lecons;
      const titres = lecons.map(l => `« ${l.titre} »`).join(', ');
      const programme = lecons.length === 1
        ? blocContexte(ctx, { guide: false })
        : [blocContexte({ ...ctx, lecon: lecons[0] }, { guide: false }), '',
           ...lecons.slice(1).map(l => [`PROGRAMME DE LA LEÇON « ${l.titre} » :`, '"""', l.habiletes_contenus, '"""'].join('\n'))].join('\n');
      const limites = blocInterdits(lecons);
      const structure = ie ? [
        "Structure : 2 ou 3 exercices courts d'évaluation des ressources (calculs, construction, vrai/faux, QCM…), sans situation complexe. Total : 10 points.",
      ] : [
        'Structure conforme à l\'APC :',
        '- PARTIE A – Évaluation des ressources (environ 12 points) : exercices courts couvrant les principales habiletés (calculs, constructions, vrai/faux, QCM…).',
        "- PARTIE B – Évaluation des compétences (environ 8 points) : une situation d'évaluation (contexte, circonstance, 1 à 3 consignes indépendantes formulées à l'impératif, 2e personne du singulier), de la même famille que les situations d'apprentissage mais pas une copie. Elle doit aboutir à une réponse concrète utile au personnage (un prix, une quantité, un choix, une décision), pas à un simple calcul demandé hors contexte. Pas de QCM ni de vrai/faux dans cette partie.",
      ];
      return [
        ROLE, '', programme, limites, '',
        'TÂCHE',
        `Rédige ${ie ? 'une interrogation écrite' : 'un devoir surveillé'} de mathématiques (${v.type}) portant sur : ${titres}.`,
        ...structure,
        '',
        'Ensuite, dans une partie séparée (pour que je puisse imprimer le sujet seul) :',
        '1. Le corrigé détaillé avec le barème question par question, détaillé par étape (ex. : 0,25 pt par ligne correcte ; accepter toute autre méthode logique).',
        ie ? null : "2. La grille de correction critériée de la Partie B : CM1 Pertinence (interprétation correcte de la situation), CM2 Utilisation correcte des outils mathématiques, CM3 Cohérence de la réponse, CP Critère de perfectionnement (au plus 10 % des points), avec indicateurs et points.",
        `Vérifie que le total fait exactement ${ie ? 10 : 20} points et que le sujet est faisable dans le temps imparti par un élève moyen.`,
        '', regles(ctx.classe),
      ].filter(x => x !== null).join('\n');
    },
  },
  {
    id: 'bepc',
    titre: 'Sujet type BEPC',
    sousTitre: '3e – structure officielle, 2 h, sur 20',
    icone: '🎓',
    classes: ['3'],
    multiLecons: true,
    champs: [],
    build(ctx) {
      const titres = ctx.lecons.map(l => `« ${l.titre} »`).join(', ');
      const p = ctx.profil;
      return [
        ROLE, '',
        'CONTEXTE',
        `- Classe de 3e en Côte d'Ivoire ; examen du BEPC, épreuve de mathématiques, durée 2 h, coefficient 4.`,
        `- Calculatrice : ${(p.materiel || []).includes('Calculatrices') ? 'autorisée' : 'tous les élèves n\'en ont pas, le sujet doit pouvoir se faire sans'}.`,
        `- Leçons du programme officiel de 3e à couvrir : ${titres}.`,
        blocInterdits(ctx.lecons),
        '',
        'TÂCHE',
        "Rédige un sujet blanc de mathématiques type BEPC, noté sur 20, qui respecte la structure de l'examen :",
        'PARTIE A – ÉVALUATION DES RESSOURCES (12,5 points)',
        '- Activités numériques (6,25 points) : 2 exercices (par exemple calculs avec fractions et racines carrées, calcul littéral, QCM).',
        '- Activités géométriques (6,25 points) : 3 exercices, dont un « Réponds par vrai ou faux ».',
        'PARTIE B – ÉVALUATION DES COMPÉTENCES (7,5 points)',
        "- Une situation complexe de la vie courante en Côte d'Ivoire : contexte, support chiffré, but, et 2 ou 3 consignes indépendantes à l'impératif. Elle mobilise plusieurs leçons et aboutit à une décision ou une réponse concrète (prix, quantité, choix).",
        '',
        'Ensuite, dans une partie séparée :',
        '1. Le corrigé détaillé avec le barème ligne par ligne, comme les corrigés officiels (ex. : « 0,25 pt par ligne », « accepter toute autre méthode logique »).',
        '2. La grille critériée de la Partie B : C1 Pertinence, C2 Utilisation correcte des outils mathématiques, C3 Cohérence, CP Perfectionnement, avec indicateurs et points.',
        'Vérifie que le total fait exactement 20 points et que tous les résultats tombent juste.',
        '', regles('3'),
      ].join('\n');
    },
  },
  {
    id: 'remediation',
    titre: 'Remédiation',
    sousTitre: 'Séance de régulation sur une difficulté',
    icone: '🔁',
    champs: [
      { id: 'difficulte', label: 'Difficulté constatée chez les élèves', type: 'textarea', requis: true, placeholder: 'Ex. : ils additionnent les numérateurs et les dénominateurs : 1/2 + 1/3 = 2/5' },
    ],
    build(ctx, v) {
      const p = ctx.profil;
      return [
        ROLE, '', blocContexte(ctx, { guide: false }), '',
        'TÂCHE',
        `Prépare une séance de régulation (remédiation) de ${p.duree} min sur cette leçon.`,
        `Difficulté constatée chez mes élèves : « ${v.difficulte} ».`,
        'Donne :',
        "1. Diagnostic : les 2 ou 3 causes probables de cette erreur, avec pour chacune un exemple d'erreur typique d'élève.",
        '2. Un test rapide de 5 minutes pour repérer les élèves concernés.',
        "3. Le déroulement : un rappel ciblé qui explique autrement que la première fois (avec un support concret de la vie courante), puis des exercices progressifs, du plus simple au plus complexe, avec leurs corrigés.",
        `4. L'organisation pour environ ${p.effectif} élèves : tutorat entre élèves, groupes de besoin, et ce que font pendant ce temps les élèves qui ont compris.`,
        '', regles(ctx.classe),
      ].join('\n');
    },
  },
];
