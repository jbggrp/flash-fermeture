/* ---------- Siège : « Voir comme » en haut à droite de l'accueil (15/12/2026, par personne depuis le 23/12) ----------
   Le siège choisit une catégorie, puis une personne : l'accueil s'affiche alors comme chez elle (calculé depuis CONFIG),
   avec une carte « qui elle est, ce qu'elle voit, ce qu'elle peut faire ». Un associé choisit seulement parmi ses restaurants.
   Les noms viennent du script (code siège obligatoire), jamais de ce fichier public. */
let vueComme = "";   // "" ou le nom du restaurant regardé
let vueQui = null;   // personne regardée par le siège : {cat, nom, resto?, acces?, estime?, bureau?, envois?, dernier?}
let catVue = "";     // catégorie ouverte dans l'écran de choix
let utilisateursVus = null;   // {associes, direction, bureau, directeurs:[{nom, resto}], retires:{resto:[noms]}}
const CATS_VUE = {   // Léo 23/12 : plusieurs restaurants = associé, un seul = direction ; Siège sur une ligne entière au-dessus
  siege:      {emoji:"🏛️", titre:"Siège", aide:""},
  restaurant: {emoji:"🍽️", titre:"Restaurant", aide:"L'accès avec le code du restaurant, partagé par l'équipe."},
  bureau:     {emoji:"🏢", titre:"Bureau", aide:"Code personnel. Arrive directement dans l'espace Bureau."},
  associe:    {emoji:"🤝", titre:"Associé", aide:"Code personnel, plusieurs restaurants."},
  direction:  {emoji:"👔", titre:"Direction", aide:"Directeurs d'un seul restaurant, avec leur code personnel ou, à défaut, le code du restaurant."},
  manager:    {emoji:"🧑‍💼", titre:"Manager", aide:"Pas de code personnel : il utilise le code de son restaurant. Noms relevés dans les envois des 30 derniers jours."},
  salarie:    {emoji:"👤", titre:"Salarié", aide:"Aucun accès prévu pour les salariés des restaurants. Avec le code du restaurant, un salarié verrait exactement la même chose que le manager. Choisir un restaurant pour voir quoi."}
};
function selecteurVue(){
  const s = $("#vue-comme"), actuel = siegeReel() ? (vueQui ? (vueQui.cat === "siege" ? "" : "cat:" + vueQui.cat) : ecran === "qui" ? "cat:" + catVue : "") : vueComme;
  const o = (val, txt) => `<option value="${esc(val)}" ${val === actuel ? "selected" : ""}>${esc(txt)}</option>`;
  s.innerHTML = siegeReel() ? o("", "🏛️ Vue siège") + `<optgroup label="Voir comme…">${Object.entries(CATS_VUE).filter(([k]) => k !== "siege").map(([k, c]) => o("cat:" + k, c.emoji + " " + c.titre)).join("")}</optgroup>`
    : o("", "🏛️ Mes restaurants") + `<optgroup label="Vue restaurant">${mesRestos().map(r => o(r.nom, "🍽️ " + r.nom)).join("")}</optgroup>`;
  const b = $("#bascule-site"), reel = siegeReel();   // directeur (28/12) : pas de choix de restaurant, et prototype seulement si autorisé ; les associés gardent les deux (Léo 23/12)
  s.hidden = !reel && !!directeur(); b.hidden = !reel && !prototypeOuvert();
  document.querySelector("header").classList.toggle("avec-vue", !s.hidden || !b.hidden);
  etatBascule(CONFIG.prototype);
  b.title = CONFIG.prototype ? "Voir le site des équipes" : "Voir le prototype";
}
/* Interrupteur siège : passer du prototype au site des équipes (et retour) sans retaper le code, en gardant la vue choisie. */
const etatBascule = actif => $("#bascule-site").setAttribute("aria-checked", actif ? "true" : "false");   // vert = prototype
$("#bascule-site").addEventListener("click", () => {
  const cle = CONFIG.prototype ? "flash-jbg" + "-session" : ["flash-jbg", "proto", "session"].join("-");   // écrit ainsi pour rester juste sur les deux sites
  try { localStorage.setItem(cle, JSON.stringify(session)); } catch(e) {}
  const url = (CONFIG.prototype ? "../" : "prototype/") + (vueComme ? "?vue=" + encodeURIComponent(vueComme) : "");
  etatBascule(!CONFIG.prototype);
  setTimeout(() => { location.href = url; }, 280);   // le temps de voir le bouton glisser (transition de 0,2 s)
});
addEventListener("pageshow", e => { if (e.persisted) etatBascule(CONFIG.prototype); });   // retour arrière : le bouton reprend l'état du site affiché
$("#vue-comme").addEventListener("change", e => { const x = e.target.value;
  vueQui = null; vueComme = "";
  if (x.startsWith("cat:")) return ecranQui(x.slice(4));
  vueComme = x; accueil(); });
const bandeauVue = () => { const qui = vueQui ? vueQui.nom : verrouille() ? "" : vueComme;
  return qui ? `<div class="apercu-vue"><span>👁️ Aperçu : comme ${esc(qui)}</span><button type="button" id="fin-apercu">Revenir à ma vue</button></div>` : ""; };
/* Bouton retour en haut de l'aperçu, comme sur les autres écrans : vers la liste d'où l'on vient (siège) ou vers ses restaurants (associé). false = pas d'aperçu */
const catRetour = () => vueQui.cat !== "siege" ? vueQui.cat : catVue || "restaurant";
const retourVue = () => vueQui ? "← " + CATS_VUE[catRetour()].titre : !verrouille() && vueComme ? "← Mes restaurants" : false;
function quitterApercu(){ if (vueQui) return ecranQui(catRetour()); vueComme = ""; accueil(); }
function brancherApercu(){
  if ($("#fin-apercu")) $("#fin-apercu").addEventListener("click", () => { vueComme = ""; vueQui = null; accueil(); });
  if ($("#autre-qui")) $("#autre-qui").addEventListener("click", quitterApercu);
}
async function chargerUtilisateurs(){
  const c = session.c, r = await fetch(CONFIG.urlEstime, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body: JSON.stringify({action:"utilisateurs", code: c})}).then(x => x.json());
  if (!r.ok || !r.associes) throw new Error(r.erreur || "refus");
  if (!session || session.c !== c) throw new Error("code");
  utilisateursVus = r; garderListe("utilisateurs", r);
}
// Managers : noms saisis dans les envois des 30 derniers jours, par restaurant (une même personne écrite autrement en majuscules ou accents = une ligne)
const cleNom = n => String(n).normalize("NFD").replace(/[^A-Za-z]/g, "").toLowerCase();
function managersVus(flashs){   // sans les directeurs (catégorie Direction) ni les noms retirés par le siège : listes tenues dans le script
  const depuis = plusJours(dateParDefaut(), -30), par = {}, u = utilisateursVus || {};
  const codes = (u.associes || []).map(a => ({nom: a.nom, resto: a.acces.slice(a.acces.indexOf(":") + 1)})).filter(a => !a.resto.includes("|"));   // directeurs avec un code personnel
  const hors = new Set([...codes, ...(u.directeurs || [])].map(d => d.resto + "|" + cleNom(d.nom)).concat(Object.entries(u.retires || {}).flatMap(([resto, l]) => l.map(n => resto + "|" + cleNom(n)))));
  (flashs || []).forEach(f => { const nom = String(f.manager || "").trim(); if (!nom || String(f.date) < depuis) return;
    const k = f.restaurant + "|" + cleNom(nom); if (hors.has(k)) return; const m = par[k] = par[k] || {nom, resto: f.restaurant, envois: 0, dernier: ""};
    m.envois++; if (f.date > m.dernier){ m.dernier = f.date; m.nom = nom; } });
  return Object.values(par).sort((a, b) => b.envois - a.envois);
}
const jourMois = d => d.slice(8, 10) + "/" + d.slice(5, 7);
const FICHES_BUREAU = {dirx:"Apprenti(e) direction d'exploitation", rh:"Apprenti(e) RH", cga:"Apprenti(e) contrôle de gestion et achats", com:"Apprenti(e) commercial", "sal-ad":"Assistante de direction", "sal-rh":"Responsable RH", "sal-chef":"Chef exécutif", "sal-com":"Commercial"};
const equipeBureau = nom => ((utilisateursVus || {}).bureau || []).filter(u => u.fiche && u.responsable.toLowerCase() === nom.toLowerCase());
const roleBureau = u => FICHES_BUREAU[u.fiche] || (equipeBureau(u.nom).length ? "Responsable, sans fiche personnelle" : "Bureau");
async function ecranQui(cat){
  if (!siegeReel()) return accueil();
  if (cat === "siege") return voirComme({cat, nom: "Siège"});
  vueQui = null; vueComme = ""; catVue = cat; type = null; ecran = "qui"; document.body.className = "accueil siege-accueil";
  document.documentElement.style.setProperty("--c", couleur(""));
  enTete("👁️ Voir comme", CATS_VUE[cat].titre, "Choisir une personne", "← Accueil"); selecteurVue();
  const ici = () => ecran === "qui" && catVue === cat && siegeReel();
  if (!utilisateursVus) utilisateursVus = lireListe("utilisateurs");
  let flashs = historique.length ? historique : null, erreur = false;
  const dessiner = () => {
    const c = CATS_VUE[cat], u = utilisateursVus, choix = [];
    const ligne = (q, sous, coul) => `<button type="button" class="qui" data-q="${choix.push(q) - 1}" style="--t:${coul || "var(--c)"}"><span><b>${esc(q.nom)}</b><small>${esc(sous)}</small></span><i>›</i></button>`;
    const attente = `<div class="statut ${erreur ? "ko" : ""}">${erreur ? "⚠️ La liste n'a pas pu être chargée." : "⏳ Chargement…"}</div>${erreur ? `<button type="button" class="btn sec" id="re-qui" style="margin-top:10px">Réessayer</button>` : ""}`;
    let h = "";
    if (cat === "restaurant" || cat === "salarie") h = CONFIG.restaurants.map(r => ligne(cat === "restaurant" ? {cat, nom: r.nom, resto: r.nom} : {cat, nom: "Un salarié", resto: r.nom}, cat === "restaurant" ? "Code du restaurant" : r.nom, r.couleur)).join("");
    else if (cat === "manager"){ const ms = managersVus(flashs);
      h = !flashs || !u ? attente : CONFIG.restaurants.map(r => { const l = ms.filter(m => m.resto === r.nom);
        return `<h3>${esc(r.nom)}</h3>` + (l.length ? l.map(m => ligne({cat, ...m}, `${m.envois} envoi${m.envois > 1 ? "s" : ""} · dernier le ${jourMois(m.dernier)}`, r.couleur)).join("") : `<p class="aide">Aucun envoi depuis 30 jours.</p>`); }).join(""); }
    else if (!u) h = attente;
    else if (cat === "bureau") h = u.bureau.filter(b => !u.direction.includes(b.nom)).map(b => ligne({cat, nom: b.nom, bureau: b}, roleBureau(b))).join("");
    else { const restos = a => a.acces.slice(a.acces.indexOf(":") + 1).split("|").filter(r => !estRetire(r)), multi = cat === "associe";
      h = (multi ? u.direction.map(n => ligne({cat, nom: n, tout: true, bureau: u.bureau.find(b => b.nom === n) || null}, "Tous les restaurants")).join("") : "")
        + u.associes.filter(a => restos(a).length > 1 === multi).map(a => ligne({cat, ...a}, restos(a).join(", "), multi ? "" : couleur(restos(a)[0]))).join("")
        + (multi ? "" : (u.directeurs || []).map(d => ligne({cat, ...d}, d.resto, couleur(d.resto))).join("")); }
    app.innerHTML = `<section class="card"><div class="cats">${Object.entries(CATS_VUE).map(([k, x]) => `<button type="button" data-cat="${k}" class="${k === cat ? "on" : ""}${k === "siege" ? " large" : ""}">${x.emoji} ${esc(x.titre)}</button>`).join("")}</div></section>
      <section class="card"><h2>${c.emoji} ${esc(c.titre)}</h2><p class="aide" style="margin:-8px 0 12px">${esc(c.aide)}</p><div class="quis">${h}</div></section>`;
    app.querySelectorAll("[data-cat]").forEach(b => b.addEventListener("click", () => ecranQui(b.dataset.cat)));
    app.querySelectorAll("[data-q]").forEach(b => b.addEventListener("click", () => voirComme(choix[+b.dataset.q])));
    if ($("#re-qui")) $("#re-qui").addEventListener("click", () => ecranQui(cat));
  };
  dessiner(); scrollTo(0,0);
  if (cat === "restaurant" || cat === "salarie") return;
  try {
    if (cat === "manager"){
      const c = session.c, liste = chargerUtilisateurs().then(() => true, () => !!utilisateursVus);
      if (!flashs){ const copie = await cacheLire(cleHisto(c)); if (copie && copie.flashs){ flashs = copie.flashs; if (ici()) dessiner(); } }
      const r = await lireHistoriqueScript(c), noms = await liste; if (!r.ok || !noms) throw new Error("code"); flashs = r.flashs || [];
    } else await chargerUtilisateurs();
  } catch(e) { erreur = true; if (utilisateursVus && (cat !== "manager" || flashs)) return; }   // on garde la copie affichée
  if (ici()) dessiner();
}
function voirComme(q){ vueQui = q; vueComme = q.resto || ""; filtreHebdo = ""; accueil(); }
/* Carte en haut de l'aperçu : qui, ce qu'elle voit, ce qu'elle peut faire, ce qu'elle n'a pas */
function droitsQui(){
  const q = vueQui, cat = q.cat, et = l => l.join(", ");
  if (cat === "bureau"){ const eq = equipeBureau(q.nom), b = q.bureau;
    return {est: roleBureau(b), acces: "Code personnel",
      voit: [b.fiche && evalsBureau(b) && "Sa fiche mensuelle et son historique", eq.length && "Les fiches de son équipe : " + et(eq.map(u => u.nom)), "Sa liste To-do"],
      fait: [b.fiche && evalsBureau(b) && `Remplir et signer sa fiche, puis l'envoyer à ${b.responsable || "son responsable"}`, eq.length && "Compléter, signer et créer le PDF des fiches de son équipe", "Gérer sa To-do", achatBureau(b) && "Faire une demande d'achat dans tous les restaurants", visiteBureau(q.nom) && "Faire une visite restaurant"],
      non: [!evalsBureau(b) && "Évaluations mensuelles, à partir du " + EVALS_DES[b.fiche].split("-").reverse().join("/"), achatBureau(b) ? "Flash, points hebdo et demandes de groupe des restaurants" : "Flash, points hebdo et demandes des restaurants", "Les fiches des autres personnes du bureau"]}; }
  const t = tuilesAccueil(vueComme, !!vueComme), titres = l => l.map(k => CONFIG.pages[k].titre), lecture = et(titres(t.pages.filter(k => k !== "estime"))), envoyer = et(envoisVisibles().map(([, e]) => e.titre)), remplir = et(t.tuiles.map(k => CONFIG[k].titre));
  const fait = ["Envoyer : " + envoyer, remplir && "Remplir : " + remplir];
  if (q.acces) return {est: cat === "associe" ? "Associé" : "Direction · " + mesRestos().map(r => r.nom).join(", "), acces: "Code personnel", voit: [(cat === "associe" ? "Ses restaurants : " : "Son restaurant : ") + et(mesRestos().map(r => r.nom)), lecture, (cat === "associe" ? "L'historique de ses restaurants" : "L'historique de son restaurant") + " (Flash et points hebdo)"],
    fait: [...fait, q.estime && "Saisir le CA TTC estimé de la semaine suivante", cat !== "associe" && (contactsControle || lireListe("contacts-controle") || {})[mesRestos()[0].nom] && "Prévenir l'associé en cas de contrôle (tuile Contrôle)"], non: ["Les autres restaurants", "Le bureau et les évaluations", "Les visites restaurant", !prototypeOuvert() && "Le prototype"]};
  if (cat === "siege" || q.tout){ const eq = equipeBureau(q.nom);
    return {est: q.tout ? "Associé" : "Compte siège", acces: q.tout ? "Code personnel, accès complet comme le siège" : "Accès siège complet", voit: ["Tous les restaurants", lecture, "Tout l'historique : Flash, points hebdo, visites", "Tous les codes d'accès (Administratif)", eq.length && "Les fiches mensuelles de son équipe : " + et(eq.map(u => u.nom)), !q.tout && "Toutes les fiches du bureau, en lecture"],
      fait: [...fait, "Saisir et modifier le CA TTC estimé", "Faire une visite restaurant", "Voir l'appli comme chaque utilisateur", eq.length && "Avec son code dans l'espace Bureau : compléter et signer les fiches de son équipe"], non: [!q.tout && "Modifier une fiche du bureau"]}; }
  return {est: (cat === "direction" ? "Directeur · " : cat === "manager" ? "Manager · " : cat === "salarie" ? "Salarié · " : "Équipe · ") + q.resto, acces: cat === "salarie" ? "Aucun accès prévu ; voici ce qu'ouvre le code du restaurant" : cat === "direction" ? "Pas de code personnel : code du restaurant, partagé par l'équipe" : "Code du restaurant, partagé par l'équipe",
    voit: ["Son restaurant seulement", lecture], fait, non: ["Les autres restaurants", "L'historique des envois", "Le bureau et les visites"]};
}
const visiteBureau = nom => /^l[ée]o\b/i.test(nom);   // même règle que voitVisite() dans bureau/
const EVALS_DES = {"sal-chef": "2027-01-20"};   // même liste que dans bureau/ : évaluations masquées jusqu'à cette date
const evalsBureau = b => new Date().toLocaleDateString("en-CA", {timeZone: "Europe/Paris"}) >= (EVALS_DES[(b || {}).fiche] || "");
const achatBureau = b => !!b && b.fiche === "sal-chef";   // même règle que ACHAT.postes dans bureau/
function carteQui(){
  const d = droitsQui(), bloc = (titre, l) => !l.some(Boolean) ? "" : `<h3>${titre}</h3><ul>${l.filter(Boolean).map(x => `<li>${esc(x)}</li>`).join("")}</ul>`;
  return `<section class="card carte-qui"><h2>${CATS_VUE[vueQui.cat].emoji} ${esc(vueQui.nom)}</h2>
      <p class="aide">${esc(d.est)}<br>🔑 ${esc(d.acces)}${vueQui.envois ? `<br>⚡ ${vueQui.envois} envoi${vueQui.envois > 1 ? "s" : ""} en 30 jours, le dernier le ${jourMois(vueQui.dernier)}` : ""}</p>
      ${bloc("👁️ Voit", d.voit)}${bloc("✅ Peut faire", d.fait)}${bloc("🚫 N'a pas accès à", d.non)}
      <div class="deux"><button type="button" class="btn sec" id="autre-qui">Changer de personne</button><button type="button" class="btn sec" id="fin-apercu">Revenir à ma vue</button></div></section>
    <p class="aide" style="text-align:center;margin:0 8px 12px">👇 Son accueil. ${vueQui.cat === "bureau" ? "Consultation seulement." : "Attention : un envoi fait depuis cet aperçu part vraiment."}</p>`;
}
function accueilBureauApercu(){   // les tuiles de bureau/ (code personnel) ; un clic ouvre l'espace Bureau de cette personne, en lecture
  document.documentElement.style.setProperty("--c", "#212221");
  enTete("Flash JBG · Bureau", vueQui.nom, "Mon espace", retourVue()); selecteurVue();
  document.body.classList.add("siege-accueil");
  app.innerHTML = carteQui() + `<div class="apps">
      <button type="button" class="appli" data-b><span class="ic">✅</span><b>To-do</b></button>
      ${evalsBureau(vueQui.bureau) ? `<button type="button" class="appli" data-b><span class="ic">📝</span><b>Évaluations mensuelles</b></button>` : ""}
      ${achatBureau(vueQui.bureau) ? `<button type="button" class="appli" data-b><span class="ic">🛒</span><b>Demande d'achat</b></button>` : ""}
      ${visiteBureau(vueQui.nom) ? `<button type="button" class="appli" data-b><span class="ic">🔍</span><b>Visite restaurant</b></button>` : ""}
    </div>`;
  app.querySelectorAll("[data-b]").forEach(b => b.addEventListener("click", () => ouvrirBureau()));
  brancherApercu(); scrollTo(0,0); prechargerListes();
}

