/* ---------- Récapitulatif (15/12/2026) : historique des fiches objectifs, points hebdo et analyses mensuelles (PDF) ----------
   Liste lue sur le script urlRecaps (un restaurant ne reçoit que ses fiches, le siège toutes). Copie gardée sur l'appareil :
   la page s'ouvre tout de suite, puis se met à jour en silence. Le PDF est envoyé par le script (aucun lien public). */
let fichesRecap = null, ongletRecap = "objectif", filtreRecapResto = "", moisRecap = "";
const TYPES_RECAP = [{id:"objectif", titre:"Objectifs", emoji:"🎯"}, {id:"hebdo", titre:"Hebdo", emoji:"📅"}, {id:"analyse", titre:"Analyses", emoji:"📈"}];
const MOIS_FR = ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
const libMois = m => { const [a, n] = m.split("-"); return MOIS_FR[+n - 1] + " " + a; };
/* Publication (Léo 30/12), objectifs et analyses mensuels seulement (les points hebdo partent tout seuls) : une nouvelle fiche arrive « en attente » (f.attente), visible du siège seulement (code siège et Victor), et de l'associé chargé de ce restaurant.
   Le bouton « Publier » la rend visible au restaurant et fait partir sa notification. Le script ne renvoie jamais une fiche en attente aux autres codes. */
const siegePublie = () => siegeReel() && !associe() && !restoVu();
/* Associé (Léo 30/12) : il publie lui-même les fiches de ses restaurants. Le script met son nom dans f.par ; le siège garde la main en secours. */
const peutPublier = f => siegePublie() || (associe() && !restoVu() && !!f.par && f.par === nomAssocie());
const fichesVues = () => (fichesRecap || []).filter(f => !f.attente || peutPublier(f));
const nomFiche = f => f.type === "hebdo" ? "📅 Semaine " + f.semaine : f.type === "objectif" ? "🎯 Objectifs" : "📈 Analyse du mois";
const attendAssocie = f => siegePublie() && !!f.par;   // vue siège : fiche laissée à l'associé, jamais dans « Publier tout »
let messagePubli = null;   // résultat de la dernière publication : {ok, texte}
async function pageRecap(p){
  messagePubli = null;
  if (!fichesRecap) fichesRecap = lireListe("recap");
  const ici = () => pageOuverte === "recap" && ecran === "page";
  const vide = !fichesRecap;   // « Chargement » affiché : la liste peut arriver par le préchargement, il faut alors réafficher
  afficherRecap(p);
  if (!CONFIG.urlRecaps) return;
  try {
    if ((await rafraichirRecap() || vide) && ici()) afficherRecap(p);
  } catch(e) {
    if (!ici() || fichesRecap) return;
    $("#recap-liste").innerHTML = `<div class="statut ko">⚠️ Récapitulatif indisponible (${e.message === "code" ? "code refusé" : "connexion ?"}).</div><button type="button" class="btn sec" id="re-recap">Réessayer</button>`;
    $("#re-recap").addEventListener("click", () => pageRecap(p));
  }
}
function afficherRecap(p){
  const siege = !restoVu();
  if (siege && CONFIG.urlRecaps) return afficherRecapSiege(p);
  if (!CONFIG.urlRecaps){ app.innerHTML = `<section class="card"><h2>${esc(p.emoji + " " + p.titre)}</h2><div class="statut">🚧 Bientôt ici : toutes les fiches objectifs, points hebdo et analyses du restaurant, sans chercher dans WhatsApp.</div></section>`; return scrollTo(0,0); }
  const toutes = fichesVues().filter(f => siege || f.resto === restoVu()), restos = [...new Set(toutes.map(f => f.resto))];   // Léo 18/12 : un restaurant ne voit que ses propres fiches
  if (filtreRecapResto && !restos.includes(filtreRecapResto)) filtreRecapResto = "";
  const vues = toutes.filter(f => f.type === ongletRecap && (!siege || !filtreRecapResto || f.resto === filtreRecapResto));
  const parMois = {}; vues.forEach(f => (parMois[f.mois] = parMois[f.mois] || []).push(f));
  const ligne = f => `<div class="fiche" style="--t:${couleur(f.resto)}"><div><b>${f.type === "hebdo" ? "Semaine " + f.semaine : f.type === "objectif" ? "Fiche objectifs" : "Analyse du mois"}${siege && !filtreRecapResto ? " · " + esc(f.resto) : ""}</b>
      <small>${esc(f.nom)}${f.taille ? " · " + Math.max(1, Math.round(f.taille / 1024)) + " Ko" : ""}</small></div><button type="button" data-pdf="${esc(f.id)}" data-nom="${esc(f.nom)}">Ouvrir</button></div>`;
  app.innerHTML = `<section class="card"><h2>${esc(p.emoji + " " + p.titre)}</h2>
      <div class="seg seg-etapes" style="margin-bottom:${siege ? 12 : 0}px">${TYPES_RECAP.map(t => `<button type="button" data-t="${t.id}" class="${t.id === ongletRecap ? "on" : ""}">${t.emoji} ${esc(t.titre)} <span class="n-recap">${toutes.filter(f => f.type === t.id && (!siege || !filtreRecapResto || f.resto === filtreRecapResto)).length}</span></button>`).join("")}</div>
      ${siege ? `<select id="recap-resto" style="width:100%;font:inherit;font-size:16px;padding:10px 12px;border:0;border-radius:12px;background:var(--champ);min-height:46px">
        <option value="">Tous les restaurants</option>${mesRestos().map(r => `<option ${r.nom === filtreRecapResto ? "selected" : ""}>${esc(r.nom)}</option>`).join("")}</select>` : ""}</section>
    <div id="recap-liste">${!fichesRecap ? `<section class="card"><div class="statut">⏳ Chargement des fiches…</div></section>`
      : Object.keys(parMois).length ? Object.keys(parMois).sort().reverse().map(m => `<section class="card"><h2>${esc(libMois(m))}</h2><div class="fiches">${parMois[m].map(ligne).join("")}</div></section>`).join("")
      : `<section class="card"><div class="statut">Aucune fiche pour l'instant.</div></section>`}</div>`;
  app.querySelectorAll("[data-t]").forEach(b => b.addEventListener("click", () => { ongletRecap = b.dataset.t; afficherRecap(p); }));
  if ($("#recap-resto")) $("#recap-resto").addEventListener("change", e => { filtreRecapResto = e.target.value; afficherRecap(p); });
  app.querySelectorAll("[data-pdf]").forEach(b => b.addEventListener("click", () => ouvrirPdfRecap(b)));
  prechargerPdfs(vues);
}
/* Récapitulatif, vue siège (Léo 15/12) : on choisit le mois, et on voit toutes les fiches de tous les restaurants de ce mois */
function afficherRecapSiege(p){
  const miennes = fichesVues().filter(f => mesRestos().some(r => r.nom === f.resto)), attente = miennes.filter(f => f.attente);
  const toutes = miennes.filter(f => !f.attente), mois = [...new Set(toutes.map(f => f.mois))].sort().reverse();
  if (!mois.includes(moisRecap)) moisRecap = mois[0] || "";
  const duMois = toutes.filter(f => f.mois === moisRecap);
  const ordre = f => f.type === "objectif" ? 0 : f.type === "hebdo" ? f.semaine : 9;
  const restos = mesRestos().map(r => r.nom), avec = restos.filter(r => duMois.some(f => f.resto === r)), sans = restos.filter(r => !avec.includes(r));
  app.innerHTML = `<section class="card"><h2>${esc(p.emoji + " " + p.titre)}</h2>
      ${mois.length ? `<select id="recap-mois" style="width:100%;font:inherit;font-size:16px;font-weight:700;padding:10px 12px;border:0;border-radius:12px;background:var(--champ);min-height:46px">
        ${mois.map(m => `<option value="${m}" ${m === moisRecap ? "selected" : ""}>${esc(libMois(m).replace(/^./, c => c.toUpperCase()))} · ${toutes.filter(f => f.mois === m).length} fiches</option>`).join("")}</select>` : ""}
      ${!fichesRecap ? `<div class="statut" style="margin:12px 0 0">⏳ Chargement des fiches…</div>` : !mois.length ? `<div class="statut" style="margin:12px 0 0">Aucune fiche pour l'instant.</div>` : ""}</section>
    ${blocPublication(attente)}
    <div id="recap-liste">${avec.map(r => `<section class="card"><h2><span class="pastille" style="background:${couleur(r)}"></span>${esc(r)}</h2><div class="fiches">
      ${duMois.filter(f => f.resto === r).sort((a, b) => ordre(a) - ordre(b)).map(f => `<div class="fiche" style="--t:${couleur(r)}"><div><b>${nomFiche(f)}</b><small>${esc(f.nom)}</small></div>
        <button type="button" data-pdf="${esc(f.id)}" data-nom="${esc(f.nom)}">Ouvrir</button></div>`).join("")}</div></section>`).join("")}
      ${mois.length && sans.length ? `<p class="aide" style="text-align:center;margin:4px 8px 12px">Aucune fiche ce mois-ci : ${sans.map(esc).join(", ")}</p>` : ""}</div>`;
  if ($("#recap-mois")) $("#recap-mois").addEventListener("change", e => { moisRecap = e.target.value; afficherRecapSiege(p); });
  app.querySelectorAll("[data-pdf]").forEach(b => b.addEventListener("click", () => ouvrirPdfRecap(b)));
  app.querySelectorAll("[data-publier]").forEach(b => b.addEventListener("click", () => publierFiches(p, b, attente.filter(f => b.dataset.publier === "*" ? !attendAssocie(f) : f.id === b.dataset.publier))));
  if ($("#essai-publi")) $("#essai-publi").addEventListener("click", e => recommencerEssai(p, e.currentTarget));
  scrollTo(0,0);
  prechargerPdfs([...attente, ...duMois]);
}
function blocPublication(attente){
  if (!fichesRecap) return "";
  const message = messagePubli ? `<div class="statut ${messagePubli.ok ? "ok" : "ko"}">${esc(messagePubli.texte)}</div>` : "";
  const essai = CONFIG.essaiPublication && siegePublie() ? `<p class="aide" style="margin:0 0 12px">🧪 Essai du prototype : les équipes ne voient aucun changement et ne reçoivent rien. La notification arrive seulement sur les téléphones du siège.</p>` : "";
  const ligne = f => `<div class="fiche" style="--t:${couleur(f.resto)}"><div><b>${esc(f.resto)}</b><small>${nomFiche(f)} · ${esc(libMois(f.mois))}</small>
        <span class="publi-actions"><button type="button" class="ouvrir" data-pdf="${esc(f.id)}" data-nom="${esc(f.nom)}">Ouvrir</button><button type="button" data-publier="${esc(f.id)}">Publier</button></span></div></div>`;
  const miennes = attente.filter(f => !attendAssocie(f)), noms = [...new Set(attente.filter(attendAssocie).map(f => f.par))], n = miennes.length;
  const carte = n ? `<section class="card a-publier"><h2>⏳ À publier (${n})</h2>${message}${essai}
      <p class="aide" style="margin:0 0 12px">Objectifs et analyses du mois, pas encore visibles du restaurant. Les points hebdo sont envoyés automatiquement.</p>
      <div class="fiches">${miennes.map(ligne).join("")}</div>
      ${n > 1 ? `<button type="button" class="btn" data-publier="*" style="margin-top:12px">Publier les ${n} auprès des équipes</button>` : ""}</section>`
    : message || essai ? `<section class="card"><h2>⏳ À publier</h2>${message}${essai}<p class="aide" style="margin:0">Rien en attente.</p>
      ${essai ? `<button type="button" class="btn sec" id="essai-publi" style="margin-top:12px">Recommencer l'essai</button>` : ""}</section>` : "";
  return carte + noms.map(nom => { const l = attente.filter(f => attendAssocie(f) && f.par === nom);
    return `<section class="card attend-associe"><h2>🤝 À publier par ${esc(nom)} (${l.length})</h2>
      <p class="aide" style="margin:0 0 12px">${esc(nom)} publie les fiches de ses restaurants. Le siège peut le faire à sa place si besoin.</p>
      <div class="fiches">${l.map(ligne).join("")}</div></section>`; }).join("");
}
const urlPubli = q => `${CONFIG.urlRecaps}?code=${encodeURIComponent(session.c)}${CONFIG.essaiPublication ? "&essai=1" : ""}${q}`;
async function publierFiches(p, b, fiches){
  if (!fiches.length || !fiches.every(peutPublier)) return;
  const restos = [...new Set(fiches.map(f => f.resto))].join(", ");
  if (!confirm(`Publier ${fiches.length > 1 ? "ces " + fiches.length + " fiches" : "cette fiche"} auprès des équipes ?\n\n${restos}\n\nLa notification part tout de suite.`)) return;
  await envoyerPubli(p, b, "&publier=" + encodeURIComponent(fiches.map(f => f.id).join(",")), r => {
    const n = (r.publiees || []).length;
    return n ? `✅ ${n > 1 ? n + " fiches publiées" : "Fiche publiée"}. ${r.telephones ? `Notification envoyée à ${r.telephones} téléphone${r.telephones > 1 ? "s" : ""}.` : "Aucun téléphone abonné aux notifications : prévenir le restaurant."}` : "Déjà publié : aucune nouvelle notification."; });
}
const recommencerEssai = (p, b) => envoyerPubli(p, b, "&recommencer=1", () => "");
async function envoyerPubli(p, b, q, texte){
  const c = session.c;
  app.querySelectorAll("[data-publier]").forEach(x => { x.disabled = true; }); b.disabled = true; b.textContent = "⏳";
  try {
    const r = await fetch(urlPubli(q)).then(x => x.json());
    if (!r.ok) throw new Error(r.erreur || "refus");
    if (!session || session.c !== c) return;
    fichesRecap = r.fiches || []; garderListe("recap", fichesRecap);
    const t = texte(r); messagePubli = t ? {ok: true, texte: t} : null;
  } catch(e) {   // réponse perdue : la liste relue dit ce qui est vraiment publié ; publier deux fois n'envoie jamais deux notifications
    if (!session || session.c !== c) return;
    await rafraichirRecap().catch(() => {});
    messagePubli = {ok: false, texte: "⚠️ Pas de confirmation du serveur. Les fiches encore affichées ici ne sont pas publiées : réessayer."};
  }
  if (session && session.c === c && pageOuverte === "recap" && ecran === "page") afficherRecap(p);
}
async function ouvrirPdfRecap(b){
  if (restoVu() && !fichesVues().some(f => f.id === b.dataset.pdf && f.resto === restoVu())) return;   // fiche d'un autre restaurant : refusée
  const fen = window.open("", "_blank");   // ouverte tout de suite (sinon le navigateur bloque la fenêtre)
  const texte = "Ouvrir"; b.disabled = true; b.textContent = "⏳";
  try {
    const f = (fichesRecap || []).find(x => x.id === b.dataset.pdf) || {id: b.dataset.pdf};
    const octets = await pdfRecap(f);   // déjà sur l'appareil = ouverture immédiate
    const url = URL.createObjectURL(new Blob([octets], {type: "application/pdf"}));
    if (fen) fen.location.href = url;
    else { const a = document.createElement("a"); a.href = url; a.download = b.dataset.nom; a.click(); }
    setTimeout(() => URL.revokeObjectURL(url), 60e3);
    b.textContent = texte;
  } catch(e) { if (fen) fen.close(); b.textContent = "⚠️ Réessayer"; }
  b.disabled = false;
}

