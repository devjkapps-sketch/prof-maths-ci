/* Prof Maths CI — logique de l'application (sans framework). */

// Numéro WhatsApp qui reçoit les avis (format international sans « + », ex. 2250700000000).
// Vide : WhatsApp demande à l'utilisateur de choisir un contact.
const WHATSAPP_NUMERO = '2250788544370';

const IAS = [
  { id: 'claude', nom: 'Claude', url: 'https://claude.ai/new' },
  { id: 'chatgpt', nom: 'ChatGPT', url: 'https://chatgpt.com/' },
  { id: 'gemini', nom: 'Gemini', url: 'https://gemini.google.com/app' },
];

const MATERIELS = ['Tableau et craie', 'Manuels élèves', 'Instruments de géométrie', 'Calculatrices', 'Photocopies possibles', 'Vidéoprojecteur'];

const PROFIL_DEFAUT = { effectif: 60, duree: 55, ville: '', materiel: ['Tableau et craie', 'Manuels élèves', 'Instruments de géométrie'] };

const etat = {
  donnees: null,
  profil: lire('profil', null),
  classe: lire('classe', '6'),
  ia: lire('ia', 'claude'),
  dernier: lire('dernier', null), // { tacheId, classe, lecons, prompt } : gardé si Android recharge la page
};

function lire(cle, defaut) {
  try { const v = localStorage.getItem('pmci.' + cle); return v === null ? defaut : JSON.parse(v); } catch { return defaut; }
}
function ecrire(cle, val) {
  try { localStorage.setItem('pmci.' + cle, JSON.stringify(val)); } catch { /* stockage indisponible */ }
}
function profil() { return { ...PROFIL_DEFAUT, ...(etat.profil || {}) }; }

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = sel => document.querySelector(sel);
const vue = () => $('#vue');

function toast(msg, ms = 4000) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('visible');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('visible'), ms);
}

/* ---------- Routage ---------- */
function route() {
  const h = location.hash.replace(/^#\/?/, '');
  const [page, arg] = h.split('/');
  $('#btn-retour').hidden = !page;
  window.scrollTo(0, 0);
  if (page === 'tache' && arg) return pageTache(arg);
  if (page === 'resultat') return pageResultat();
  if (page === 'profil') return pageProfil();
  if (page === 'aide') return pageAide();
  return pageAccueil();
}

/* ---------- Accueil ---------- */
function pageAccueil() {
  const p = etat.profil;
  const taches = TACHES.map(t => `
    <a class="tache" href="#/tache/${t.id}">
      <span class="ico" aria-hidden="true">${t.icone}</span>
      <span><strong>${esc(t.titre)}</strong><small>${esc(t.sousTitre)}</small></span>
    </a>`).join('');
  vue().innerHTML = `
    <h1>Que veux-tu préparer ?</h1>
    <p class="intro">Maths 6e–3e, programme ivoirien. L'app prépare la demande, ton IA gratuite (Claude, ChatGPT ou Gemini) rédige le document.</p>
    <a class="lien-aide-accueil" href="#/aide">▶ Nouveau ? <b>Comment ça marche</b> (1 minute)</a>
    ${carteInstallation()}
    ${p ? '' : `<div class="bandeau">👋 Première visite ? <a href="#/profil">Renseigne ta classe</a> (effectif, matériel) pour des documents adaptés. Ou commence directement.</div>`}
    <div class="taches">${taches}</div>
    <a class="btn secondaire" href="#/aide">Comment ça marche ?</a>
    <p class="pied">Basé sur les programmes et la progression officiels (DPFC). Relis toujours le document produit par l'IA avant de l'utiliser en classe.</p>`;
  $('#btn-installer')?.addEventListener('click', async () => {
    const ev = installation.evenement;
    if (!ev) { $('#install-manuel').hidden = false; $('#btn-installer').hidden = true; return; }
    installation.evenement = null;
    ev.prompt();
    const choix = await ev.userChoice.catch(() => null);
    if (choix && choix.outcome === 'accepted') ecrire('install.fait', true);
    route();
  });
  $('#btn-plus-tard')?.addEventListener('click', () => { ecrire('install.plusTard', Date.now()); route(); });
}

/* ---------- Formulaire d'une tâche ---------- */
function pageTache(id) {
  const t = TACHES.find(x => x.id === id);
  if (!t) return pageAccueil();
  const classes = t.classes || ['6', '5', '4', '3'];
  if (!classes.includes(etat.classe)) etat.classe = classes[0];

  const dessiner = () => {
    const lecons = etat.donnees.classes[etat.classe];
    const memo = lire('lecon.' + etat.classe, 0);
    const optionsLecons = [1, 2, 3].map(tri => {
      const ls = lecons.map((l, i) => ({ l, i })).filter(x => x.l.trimestre === tri);
      return `<optgroup label="${tri === 1 ? '1er' : tri + 'e'} trimestre">${ls.map(({ l, i }) =>
        `<option value="${i}" ${i === memo ? 'selected' : ''}>${l.n}. ${esc(l.titre)} (${l.heures} h)</option>`).join('')}</optgroup>`;
    }).join('');

    const choixLecons = t.multiLecons ? `
      <span class="label">Leçons concernées</span>
      <div class="coches" id="lecons">${lecons.map((l, i) => `
        <label class="coche"><input type="checkbox" value="${i}" ${t.id === 'bepc' ? 'checked' : ''}> <span>${l.n}. ${esc(l.titre)}</span></label>`).join('')}
      </div>` : `
      <label for="lecon">Leçon</label>
      <select id="lecon">${optionsLecons}</select>
      <details class="programme"><summary>Voir le programme officiel de la leçon</summary><div id="apercu" class="prog"></div></details>`;

    const champs = t.champs.map(c => {
      const val = lire(`champ.${t.id}.${c.id}`, c.defaut || '');
      let input;
      if (c.type === 'select') input = `<select id="c-${c.id}">${c.options.map(o => `<option ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
      else if (c.type === 'textarea') input = `<textarea id="c-${c.id}" placeholder="${esc(c.placeholder || '')}">${esc(val)}</textarea>`;
      else input = `<input type="text" id="c-${c.id}" placeholder="${esc(c.placeholder || '')}" value="${esc(c.type === 'text' ? '' : val)}">`;
      return `<label for="c-${c.id}">${esc(c.label)}</label>${input}`;
    }).join('');

    vue().innerHTML = `
      <h1>${t.icone} ${esc(t.titre)}</h1>
      <p class="intro">${esc(t.sousTitre)}</p>
      <span class="label">Classe</span>
      <div class="segments" role="group" aria-label="Classe">${['6', '5', '4', '3'].map(c => `
        <button type="button" data-classe="${c}" aria-pressed="${c === etat.classe}" ${classes.includes(c) ? '' : 'disabled'}>${NOM_CLASSE[c]}</button>`).join('')}
      </div>
      ${choixLecons}
      ${champs}
      <div class="erreur" id="erreur" hidden></div>
      <button class="btn" id="generer">Préparer ma demande</button>`;

    vue().querySelectorAll('[data-classe]').forEach(b => b.addEventListener('click', () => {
      etat.classe = b.dataset.classe; ecrire('classe', etat.classe); dessiner();
    }));
    const sel = $('#lecon');
    if (sel) {
      const maj = () => { $('#apercu').innerHTML = formaterProgramme(lecons[+sel.value].habiletes_contenus); };
      sel.addEventListener('change', () => { ecrire('lecon.' + etat.classe, +sel.value); maj(); });
      maj();
    }
    $('#generer').addEventListener('click', () => generer(t, lecons));
  };
  dessiner();
}

function generer(t, lecons) {
  const err = $('#erreur');
  err.hidden = true;
  let choisies;
  if (t.multiLecons) {
    choisies = [...vue().querySelectorAll('#lecons input:checked')].map(i => lecons[+i.value]);
    if (!choisies.length) { err.textContent = 'Coche au moins une leçon.'; err.hidden = false; return; }
  } else {
    choisies = [lecons[+$('#lecon').value]];
  }
  const v = {};
  for (const c of t.champs) {
    const el = $('#c-' + c.id);
    v[c.id] = el.value.trim();
    if (c.requis && !v[c.id]) { err.textContent = `Remplis le champ « ${c.label} ».`; err.hidden = false; el.focus(); return; }
    if (c.type !== 'text') ecrire(`champ.${t.id}.${c.id}`, v[c.id]);
  }
  const ctx = { profil: profil(), classe: etat.classe, lecon: choisies[0], lecons: choisies };
  const prompt = t.build(ctx, v);
  etat.dernier = { tacheId: t.id, classe: etat.classe, lecons: choisies, prompt };
  ecrire('dernier', etat.dernier);
  location.hash = '#/resultat';
}

/* Relances proposées après le premier document, selon la tâche */
const SUITES = {
  fiche: ['Fais-moi la séance suivante de la même leçon.', 'Propose une autre situation d\'apprentissage pour cette séance.'],
  situation: ['Développe la situation n° 1 en fiche de séance complète.', 'Rends la situation n° 2 plus simple pour mes élèves.'],
  exercices: ['Rends l\'exercice 2 plus facile pour les élèves en difficulté.', 'Donne-moi 3 autres exercices du même niveau.'],
  evaluation: ['Fais un deuxième sujet de même difficulté pour l\'autre groupe.', 'Rends le sujet un peu plus facile, avec le même barème.'],
  bepc: ['Fais un deuxième sujet type BEPC sur d\'autres leçons.', 'Fais une fiche de révision des méthodes utilisées dans ce sujet.'],
  remediation: ['Propose 5 exercices de plus pour s\'entraîner à la maison.', 'Fais une petite évaluation pour vérifier que la difficulté est surmontée.'],
};
function suiteIA(id) {
  return ['Mets ce document dans un fichier Word.', 'Vérifie tous les calculs et la cohérence des données, puis corrige les erreurs.', ...(SUITES[id] || [])];
}

/* Programme officiel lisible : chaque habileté (verbe) en gras, ses contenus en liste */
function formaterProgramme(texte) {
  if (!texte) return '<p>—</p>';
  const blocs = [];
  for (const brut of texte.split('\n')) {
    const l = brut.trim();
    if (!l) continue;
    const dernier = blocs[blocs.length - 1];
    if (/^[-◾]/.test(l)) {
      const item = l.replace(/^[-◾]\s*/, '');
      if (dernier && dernier.items) dernier.items.push(item); else blocs.push({ titre: '', items: [item] });
    } else if (dernier && !/^[A-ZÀ-ÖÉÈÊ]/.test(l)) {
      // suite de la ligne précédente (formule coupée par le PDF)
      if (dernier.items && dernier.items.length) dernier.items[dernier.items.length - 1] += ' ' + l; else dernier.titre += ' ' + l;
    } else {
      blocs.push({ titre: l, items: [] });
    }
  }
  return blocs.map(b => {
    const [verbe, ...reste] = b.titre.split(' ');
    const titre = b.titre ? `<p><b>${esc(verbe)}</b>${reste.length ? ' ' + esc(reste.join(' ')) : ''}</p>` : '';
    const liste = b.items.length ? `<ul>${b.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : '';
    return titre + liste;
  }).join('');
}

/* ---------- Résultat ---------- */
function pageResultat() {
  const d = etat.dernier && { ...etat.dernier, tache: TACHES.find(x => x.id === etat.dernier.tacheId) };
  if (!d || !d.tache) { location.hash = '#/'; return; }
  const titres = d.lecons.length > 3 ? `${d.lecons.length} leçons` : d.lecons.map(l => esc(l.titre)).join(', ');
  const boutons = [...IAS].sort((a, b) => (b.id === etat.ia) - (a.id === etat.ia)).map(ia => `
    <button class="btn ia ${ia.id === etat.ia ? 'prefere' : ''}" data-ia="${ia.id}">Copier et ouvrir ${ia.nom}</button>`).join('');
  vue().innerHTML = `
    <h1>Ta demande est prête ✅</h1>
    <div class="recap"><b>${esc(d.tache.titre)}</b> · ${NOM_CLASSE[d.classe]} · ${titres}</div>
    <ol class="etapes">
      <li>Appuie sur un bouton vert : la demande est copiée et l'IA s'ouvre.</li>
      <li>Dans la zone de message, <b>appui long → Coller</b>, puis envoie.</li>
      <li>Relis le document et demande des corrections si besoin.</li>
    </ol>
    ${boutons}
    <button class="btn secondaire" id="copier">Copier seulement</button>
    <h2>Ensuite, tu peux demander à l'IA</h2>
    <div class="astuces"><ul>${suiteIA(d.tache.id).map(x => `<li>« ${esc(x)} »</li>`).join('')}</ul></div>
    <h2>Le résultat était-il utilisable ?</h2>
    <div class="avis">
      <button class="btn secondaire" data-avis="oui">👍 Oui</button>
      <button class="btn secondaire" data-avis="non">👎 Pas vraiment</button>
    </div>
    <details class="programme"><summary>Voir la demande complète</summary>
      <textarea class="prompt" readonly id="texte-prompt">${esc(d.prompt)}</textarea>
    </details>
    <a class="btn secondaire" href="#/">Nouvelle préparation</a>`;

  vue().querySelectorAll('[data-ia]').forEach(b => b.addEventListener('click', async () => {
    const ia = IAS.find(x => x.id === b.dataset.ia);
    etat.ia = ia.id; ecrire('ia', ia.id);
    const ok = await copier(d.prompt);
    toast(ok ? `Copié ! Dans ${ia.nom} : appui long → Coller → Envoyer.` : 'Copie impossible : ouvre « Voir la demande complète » et copie le texte.', 6000);
    setTimeout(() => { location.href = ia.url; }, ok ? 900 : 2500);
  }));
  $('#copier').addEventListener('click', async () => {
    toast(await copier(d.prompt) ? 'Copié ! Colle-le dans ton IA.' : 'Copie impossible : copie le texte de « Voir la demande complète ».');
  });
  vue().querySelectorAll('[data-avis]').forEach(b => b.addEventListener('click', () => {
    const msg = `Avis Prof Maths CI : ${b.dataset.avis === 'oui' ? '👍 utilisable' : '👎 pas vraiment'}\n` +
      `Tâche : ${d.tache.titre} | Classe : ${NOM_CLASSE[d.classe]} | Leçon : ${d.lecons.map(l => l.titre).join(', ')} | IA : ${IAS.find(x => x.id === etat.ia).nom}\n` +
      `Commentaire : `;
    location.href = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(msg)}`;
  }));
}

async function copier(texte) {
  try {
    if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(texte); return true; }
  } catch { /* on tente la méthode de secours */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = texte; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, texte.length);
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}

/* ---------- Profil ---------- */
function pageProfil() {
  const p = profil();
  vue().innerHTML = `
    <h1>Ma classe</h1>
    <p class="intro">Ces informations restent sur ton téléphone. Elles servent à adapter les documents.</p>
    <label for="p-effectif">Effectif moyen de mes classes</label>
    <input type="number" id="p-effectif" inputmode="numeric" min="5" max="200" value="${esc(p.effectif)}">
    <label for="p-duree">Durée d'une séance (minutes)</label>
    <input type="number" id="p-duree" inputmode="numeric" min="20" max="240" value="${esc(p.duree)}">
    <label for="p-ville">Ville de l'établissement (facultatif)</label>
    <input type="text" id="p-ville" placeholder="Ex. : Bouaké" value="${esc(p.ville)}">
    <span class="label">Matériel disponible</span>
    <div class="coches">${MATERIELS.map(m => `
      <label class="coche"><input type="checkbox" value="${esc(m)}" ${p.materiel.includes(m) ? 'checked' : ''}> <span>${esc(m)}</span></label>`).join('')}
    </div>
    <button class="btn" id="enregistrer">Enregistrer</button>`;
  $('#enregistrer').addEventListener('click', () => {
    const n = (id, min, max, def) => { const x = parseInt($(id).value, 10); return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : def; };
    etat.profil = {
      effectif: n('#p-effectif', 5, 200, PROFIL_DEFAUT.effectif),
      duree: n('#p-duree', 20, 240, PROFIL_DEFAUT.duree),
      ville: $('#p-ville').value.trim(),
      materiel: [...vue().querySelectorAll('.coche input:checked')].map(i => i.value),
    };
    ecrire('profil', etat.profil);
    toast('Enregistré ✅');
    location.hash = '#/';
  });
}

/* ---------- Aide ---------- */
function pageAide() {
  vue().innerHTML = `
    <h1>Comment ça marche ?</h1>
    <h2>Avant de commencer</h2>
    <p>Il te faut un compte gratuit sur au moins une IA. Le plus simple sur Android : <b>Gemini</b>, déjà lié à ton compte Google (celui du Play Store). Tu peux aussi installer <b>ChatGPT</b> ou <b>Claude</b> depuis le Play Store et créer un compte avec ton adresse Gmail. C'est gratuit, sans carte bancaire.</p>
    <h2>Les étapes</h2>
    <ol class="etapes">
      <li>Choisis ce que tu veux préparer, la classe et la leçon.</li>
      <li>L'app écrit une demande précise, avec le programme officiel de la leçon (habiletés, contenus, consignes du guide).</li>
      <li>Tu la colles dans ton IA gratuite : Claude, ChatGPT ou Gemini.</li>
      <li>L'IA rédige le document. Tu le relis, tu l'ajustes, tu l'imprimes.</li>
    </ol>
    <h2>Bons réflexes</h2>
    <div class="astuces"><ul>
      <li><b>Relis toujours</b> : l'IA peut se tromper dans un calcul. Demande-lui « Vérifie tous les calculs ».</li>
      <li><b>Quota gratuit</b> : les versions gratuites limitent le nombre de messages. Si tu es bloqué, essaie une autre IA.</li>
      <li><b>Une demande = un document</b> : pour la séance suivante, reste dans la même conversation et demande « la séance suivante ».</li>
      <li><b>Word</b> : demande « Mets ce document dans un fichier Word », ou copie le texte dans Word / WPS.</li>
    </ul></div>
    <h2>Le bouton « Ma classe »</h2>
    <p>Indique une fois ton effectif, la durée d'une séance, ta ville et le matériel disponible. L'app les ajoute à chaque demande : l'IA prévoit alors des groupes adaptés à ton effectif, minute les séances sur ta durée, choisit des exemples de ta région et n'utilise que le matériel que tu as.</p>
    <h2>Installer l'app</h2>
    <p>Dans Chrome : menu ⋮ → <b>Ajouter à l'écran d'accueil</b>. Elle fonctionne ensuite même sans connexion (seule l'IA a besoin d'Internet).</p>
    <h2>Sources</h2>
    <ul class="sources">
      <li><a href="https://dpfc-ci.net/progressions/2024-2025/MATHS%20-%20Progressions%20du%20secondaire%202024-2025.pdf" target="_blank" rel="noopener">Progressions annuelles de mathématiques 2024-2025</a> (DPFC)</li>
      <li><a href="https://dpfc-ci.net/dpfc/programmes/maths/" target="_blank" rel="noopener">Programmes éducatifs et guides d'exécution 6e–3e</a> (DPFC, 2023)</li>
    </ul>
    <p class="aide-champ">Le texte des programmes a été extrait automatiquement des PDF officiels puis nettoyé : il peut rester des coquilles. Une erreur ? Signale-la avec le bouton 👎 après une préparation.</p>`;
}

/* ---------- Démarrage ---------- */
$('#btn-retour').addEventListener('click', () => { history.length > 1 ? history.back() : (location.hash = '#/'); });
window.addEventListener('hashchange', route);

fetch('data/lecons.json')
  .then(r => r.json())
  .then(d => { etat.donnees = d; route(); })
  .catch(() => { vue().innerHTML = '<h1>Chargement impossible</h1><p>Vérifie ta connexion puis recharge la page.</p>'; });

/* Installation (PWA) : carte bien visible en haut de l'accueil tant que l'app n'est pas installée.
   Si Chrome propose l'installation, le bouton l'ouvre ; sinon il montre la marche à suivre. */
const installation = { evenement: null };
const enModeApp = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
if (enModeApp()) ecrire('install.fait', true);
function carteInstallation() {
  if (enModeApp() || lire('install.fait', false)) return '';
  const plusTard = lire('install.plusTard', 0);
  if (plusTard && Date.now() - plusTard < 3 * 24 * 3600 * 1000) return ''; // revient après 3 jours
  return `<div class="carte-install">
      <div class="ci-titre">📲 Mets l'app sur ton écran d'accueil</div>
      <p>Tu la retrouves en un geste, comme une vraie application, même sans connexion.</p>
      <p id="install-manuel" class="ci-manuel" hidden>Dans Chrome : touche le menu <b>⋮</b> en haut à droite, puis <b>Ajouter à l'écran d'accueil</b>, puis <b>Installer</b>.</p>
      <div class="install-btns"><button class="btn" id="btn-installer">Ajouter à l'écran d'accueil</button><button class="btn secondaire" id="btn-plus-tard">Plus tard</button></div>
    </div>`;
}
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installation.evenement = e;
  if (!location.hash.replace(/^#\/?/, '')) route();
});
window.addEventListener('appinstalled', () => { installation.evenement = null; ecrire('install.fait', true); if (!location.hash.replace(/^#\/?/, '')) route(); toast('App ajoutée à l\'écran d\'accueil ✅'); });

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
