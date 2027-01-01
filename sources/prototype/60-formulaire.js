/* ---------- Écran 2 bis : choix du récap ---------- */
function ecranRecaps(seul){
  if (!session) return ecranConnexion();
  seul = seul === true || accueilVide();
  type = null; ecran = seul ? "accueil" : "recaps"; document.body.className = "choix-recap";
  const resto = restoVu();
  document.documentElement.style.setProperty("--c", couleur(resto));
  if (seul) enTete("⚡ Flash", resto || "Groupe JBG", dateLongue(dateParDefaut()), retourVue(), true);   // accueil réduit à « Flash »
  else enTete("⚡ Flash", resto || "Groupe JBG", dateLongue(dateParDefaut()), "← Accueil");
  app.innerHTML = `<section class="card"><h2>Que veux-tu envoyer ?</h2><div class="envois">
    ${envoisVisibles().map(([k,e]) => `<button type="button" class="envoi" data-envoi="${k}">
      <span class="e">${e.emoji}</span><span><b>${esc(e.titre)}</b><small>${esc(e.resume)}</small></span></button>`).join("")}
    </div></section>${seul ? `<div class="stack"><button type="button" class="lien-siege" id="changer-code">${verrouille() ? "Changer de code" : "Se déconnecter"}</button></div>` : ""}`;
  app.querySelectorAll("[data-envoi]").forEach(b => b.addEventListener("click", () => ouvrir(b.dataset.envoi)));
  if (seul) $("#changer-code").addEventListener("click", deconnecter);
  scrollTo(0,0);
}

/* ---------- Écran 3 : le formulaire ---------- */
function ouvrir(t){
  type = t;
  v = brouillons[t] = brouillons[t] || {};
  majDate();
  const autres = Object.values(brouillons);
  if (!v.manager){ const m = autres.find(b => b && b.manager); if (m) v.manager = m.manager; }
  if (restoVu()) v.restaurant = restoVu();   // code du restaurant, directeur, ou « Voir comme » du siège
  else if (!v.restaurant){ const r = autres.find(b => b && b.restaurant); if (r) v.restaurant = r.restaurant; }
  if (estAppli(t) && v.restaurant && !demandeOuverte(t, v.restaurant)) v.restaurant = "";
  if (t === "hebdo"){
    preparerHebdo();
    if (!v.debut || !v.fin) Object.assign(v, semaineParDefaut());
    delete v.semaine;
    if (!v.fiche) v.fiche = nouvelIdHebdo();   // même fiche = même ligne dans l'historique
  }
  choixResto = !v.restaurant;
  rendu(); scrollTo(0,0);
}

// Date du jour : automatique et non modifiable, pour tout le monde (siège compris)
function majDate(){ v.date = dateParDefaut(); delete v.dateJour; }
// Appli restée ouverte (onglet, écran d'accueil du téléphone) : on vérifie la date au retour et chaque minute
let jourAffiche = dateParDefaut();
function verifierJour(){
  const j = dateParDefaut();
  if (j === jourAffiche || document.body.classList.contains("mode-siege")) return;
  jourAffiche = j;
  if (!session) return;
  if (type === "hebdo" && v.enregistre){ $("#modal").classList.remove("open"); ouvrir("hebdo"); }   // PDF créé un autre jour : fiche vide
  else if (type){ majDate(); rendu(); } else if (ecran === "recaps") ecranRecaps(); else accueil();
}
/* Appli restée ouverte : UNE seule vérification du code au premier retour sur l'appli
   (code changé par le siège → on redemande le code ; bon code → rien ne change) */
let codeControle = false;
async function controlerCode(){
  if (codeControle || !session || !CONFIG.urlScript) return;
  codeControle = true;
  try {
    const r = await fetch(CONFIG.urlScript + "?connexion=" + encodeURIComponent(session.c)).then(x => x.json());
    if (r && r.ok === false && r.erreur === "code") deconnecter();
  } catch(e) { codeControle = false; }   // pas de réseau : on réessaiera au prochain retour
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) controlerCode(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) verifierJour(); });
addEventListener("pageshow", verifierJour);
addEventListener("focus", verifierJour);
setInterval(verifierJour, 60e3);

function champsVentes(resto){
  return ventesDe(resto).flatMap(it => it.type === "pdj"
    ? [{id:"pdj_nb", label:`${it.label} : nombre vendus`, type:"nombre"}, {id:"pdj_nom", label:`${it.label} : nom + prix`, type:"texte", placeholder:"Ex. Blanquette de veau 19 €"}]
    : it.type === "texte" ? [{id:it.id, label:it.label, type:"texte"}]
    : [{id:it.id, label:`${it.emoji} ${it.label}`, type:"nombre", demi:true}]);
}

function rendu(){
  if (!session) return ecranConnexion();
  if (!type) return ecran === "recaps" ? ecranRecaps() : ecran === "page" ? ecranPage(pageOuverte) : accueil();
  document.body.className = "formulaire";
  appliquerObjectif(); appliquerCaMidi(); appliquerCumul(); appliquerAvis(); appliquerMeteo();
  const y = scrollY;
  sections = [{titre:"🍽️ Infos", champs: envoi().infos || CONFIG.infos}, ...envoi().sections.map(s => s.ventes ? {...s, champs: champsVentes(v.restaurant)} : s)];
  champs = sections.flatMap(s => s.champs);
  app.innerHTML = sections.map((s,i) => `
    <section class="card"><h2>${esc(s.titre)}<span class="cpt" id="cpt-${i}"></span></h2>
      <div class="grid">${s.champs.map(champ).join("")}</div>
      ${i === 0 && type === "start" ? `<div id="meteo">${blocMeteo()}</div>` : ""}
      ${s.calc || s.groupe ? `<div class="calc" id="calc"></div>` : ""}
      ${s.cumul && apo(v) ? `<div class="calc" id="calc-cumul"></div><p class="cumul-note" id="cumul-note"></p>` : ""}${s.cumul && accesEstime() ? `<div id="ref-hebdo"></div>` : ""}
    </section>`).join("");
  lier(); maj(); scrollTo(0, y);
}

function champ(f){
  const val = v[f.id];
  let html = "";
  if (f.type === "liste"){
    const r = CONFIG.restaurants.find(x => x.nom === val);
    html = r && !choixResto
      ? `<div class="resto-choisi"><span class="pastille" style="background:${r.couleur}"></span><b>${esc(r.nom)}</b>${restoVu() ? "" : `<button type="button" class="lien" id="changer-resto">Changer</button>`}</div>`
      : `<div class="tuiles">${mesRestos().filter(x => !estAppli() || demandeOuverte(type, x.nom)).map(x => `<button type="button" class="tuile${val===x.nom?" on":""}" data-resto="${esc(x.nom)}" style="--t:${x.couleur}">${esc(x.nom)}</button>`).join("")}</div>`;
  } else if (f.type === "boutons"){
    const r = val?.r;
    html = `<div class="seg" data-id="${f.id}">${f.options.map(o => {
        const ton = f.detailSi ? (o === f.detailSi ? " ko" : " ok") : "";
        return `<button type="button" data-v="${esc(o)}" class="${r===o?"on":""}${ton}">${esc(o)}</button>`; }).join("")}</div>`
      + (f.detailSi ? `<div class="detail" ${r===f.detailSi?"":"hidden"}><input type="text" data-det="${f.id}" placeholder="${esc(f.detailLabel)}" value="${esc(val?.d)}"></div>` : "");
  } else if (f.type === "photo"){
    const p = photos[f.id];
    // l'input fichier est posé (invisible) sur toute la zone : sur iPhone, le toucher arrive directement dessus
    html = `<div class="photo${p?" a":""}">${p?`<img src="${p.url}" alt="">`:""}<span>${p?"✓ Photo prise · reprendre":f.galerie?"📸 Ajouter la capture":"📸 Prendre la photo"}</span>
      <input type="file" accept="image/*" ${f.galerie ? "" : `capture="environment" `}id="${f.id}" data-photo="${f.id}" aria-label="${esc(f.label)}"></div>`;
  } else if (f.type === "date"){
    html = `<div class="resto-choisi"><b>${esc(f.demi ? dateCourte(val) : dateLongue(val))}</b></div>`;   // version courte dans une demi-case : tient sur une ligne
  } else if (f.type === "zone"){
    html = `<textarea id="${f.id}" data-id="${f.id}" ${f.max?`maxlength="${f.max}"`:""} placeholder="${esc(f.placeholder||"")}">${esc(val)}</textarea>`;
  } else {
    const t = {nombre:`number" inputmode="decimal" step="any`, jour:`date" min="${dateParDefaut()}`, dateLibre:"date", heure:"time", tel:`tel" inputmode="tel" autocomplete="off`, mail:`email" inputmode="email" autocapitalize="off`}[f.type] || "text";
    const inp = `<input id="${f.id}" data-id="${f.id}" type="${t}" placeholder="${esc(f.placeholder||"")}" value="${esc(val)}"${fixe(f.id) ? " readonly" : ""}>`;
    html = f.unite ? `<div class="u">${inp}<span>${esc(f.unite)}</span></div>` : inp;
  }
  const marque = f.id === "obj_ms" && sansObjMs(v) ? "" : f.optionnel && f.id !== "obj_ms" ? `<span class="opt">(facultatif)</span>` : `<span class="req">*</span>`;
  return `<div class="f${f.demi?" demi":""}${visible(f)?"":" cache"}" id="f-${f.id}"><label class="l" ${f.type==="liste"||f.type==="boutons"?"":`for="${f.id}"`}>${esc(f.label)} ${marque}</label>${html}${aideDe(f)?`<div class="aide">${esc(aideDe(f))}</div>`:""}<div class="miss">À remplir</div></div>${f.id === "g_note" ? blocAvis() : ""}`;
}

function aideDe(f){
  if (f.type === "jour" && v[f.id] && v[f.id] < dateParDefaut()) return "⚠️ Date déjà passée";
  if (f.type === "tel" && String(v[f.id] ?? "").trim() && !rempli(f)) return "Au moins 10 chiffres";
  if (f.id === "fin" && v.fin && v.debut && v.fin < v.debut) return "⚠️ La fin est avant le début";
  if (reprisDu16h(f.id)) return "Repris du Flash 16h (modifiable)";
  if (f.id === "g_nb" && avisAuto()) return "Automatique (Google) : reçus depuis 6h";
  if (f.id === "g_note" && avisAuto()) return "Automatique (Google)";
  if (f.id === "ca_cumul" && cumulAuto()) return `Auto : ${eur(cumulVeille())} jusqu'à hier + CA du jour`;
  if (f.id === "obj_ms" && sansObjMs(v)) return "";
  if (fixe(f.id) && f.id !== "objectif") return type === "start" && f.id === "obj_ms" ? "Fixé par le siège pour le mois" : "Fixé par le siège pour ce jour";
  return f.aide;
}
function lier(){
  app.querySelectorAll("input[data-id],textarea[data-id]").forEach(el =>
    el.addEventListener("input", () => {
      if (el.readOnly) return;
      v[el.dataset.id] = el.value;
      if (el.dataset.id === "date" && avecObjectif()) rendu(); else { maj(); majAide(el.dataset.id); if (el.dataset.id === "debut") majAide("fin"); }
    }));
  app.querySelectorAll("[data-resto]").forEach(b => b.addEventListener("click", () => {
    v.restaurant = b.dataset.resto; choixResto = false; rendu(); }));
  const ch = $("#changer-resto"); if (ch) ch.addEventListener("click", () => { choixResto = true; rendu(); });
  app.querySelectorAll(".seg").forEach(seg => seg.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const id = seg.dataset.id, f = champs.find(x => x.id === id);
    seg.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
    v[id] = {r:b.dataset.v, d:v[id]?.d || ""};
    const det = seg.nextElementSibling;
    if (det && f.detailSi){ det.hidden = b.dataset.v !== f.detailSi; if (!det.hidden) det.querySelector("input").focus(); }
    maj();
  }));
  app.querySelectorAll("[data-det]").forEach(el => el.addEventListener("input", () => {
    v[el.dataset.det] = {...(v[el.dataset.det]||{}), d:el.value}; maj(); }));
  app.querySelectorAll("[data-photo]").forEach(brancherPhoto);
}
function brancherPhoto(el){
  el.addEventListener("change", async () => {
    const fichier = el.files && el.files[0]; if (!fichier) return;
    const id = el.dataset.photo, file = await compresser(fichier, id);
    if (photos[id]) URL.revokeObjectURL(photos[id].url);
    photos[id] = {file, url: URL.createObjectURL(file)};
    photoGarder(id, file);
    rendu(); verifierPhotosDifferentes();
  });
}
// Retour sur l'appli après être passé sur une autre appli : iPhone peut laisser les boutons photo « morts ».
// On remplace les champs photo par des neufs (sans toucher au reste du formulaire).
function photosNeuves(){
  if (!type || $("#modal").classList.contains("open")) return;
  app.querySelectorAll("[data-photo]").forEach(el => { const n = el.cloneNode(false); n.value = ""; el.replaceWith(n); brancherPhoto(n); });
}
let minuteurRetour = null;
document.addEventListener("visibilitychange", () => {
  clearTimeout(minuteurRetour);
  if (document.visibilityState === "visible") minuteurRetour = setTimeout(photosNeuves, 1200);   // délai : laisse arriver une photo qu'on vient de prendre
});
addEventListener("pageshow", e => { if (e.persisted) photosNeuves(); });

