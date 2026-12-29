/* ---------- CA TTC estimé (Léo 23/12/2026) ----------
   La direction saisit le CA TTC estimé de chaque jour de la semaine suivante, et peut corriger la semaine en cours de demain à dimanche
   (Léo 29/12/2026 : jamais aujourd'hui ni les jours passés ; le script refuse aussi). En haut : ce qu'il reste à faire pour l'objectif du mois.
   L'objectif du siège (onglet « Objectifs ») n'est jamais modifié : le point hebdo montre réalisé / N-1 / estimé siège / estimé directeur.
   Tous les restaurants (Léo 24/12/2026), avec les accès personnels et le siège seulement : jamais avec le code du restaurant.
   estimes = {restaurant: réponse du script {peut, lundis, jours:{date: montant}, n1:{date: montant}}} */
let estimes = {}, estimeChoix = "", estimeSem = "", estimeSaisie = {}, estimesDemandes = {};
const accesEstime = () => !!CONFIG.urlEstime && !vueComme && (associe() || siegeReel());   // vue d'un restaurant (« Voir comme ») : absent, comme pour l'équipe
const estimeResto = () => { const l = mesRestos().map(r => r.nom); return l.length === 1 ? l[0] : l.includes(estimeChoix) ? estimeChoix : ""; };   // "" = restaurant à choisir
const repEstime = nom => estimes[nom] || (estimes[nom] = lireListe("estime-" + nom));
const plusJours = (s, n) => { const d = new Date(s + "T12:00"); d.setDate(d.getDate() + n); return iso(d); };
const semaineDe = lundi => [0,1,2,3,4,5,6].map(i => plusJours(lundi, i));
const lundiDe = s => plusJours(s, -((new Date(s + "T12:00").getDay() + 6) % 7));
const KEY_ESTIME = "flash-jbg-proto-estime-saisie";
async function appelEstime(nom, corps){
  const c = session.c, r = await fetch(CONFIG.urlEstime, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"},
    body: JSON.stringify({action:"estime", base: CONFIG.baseDemandes || undefined, code: c, restaurant: nom, ...corps})}).then(x => x.json());
  if (!r.ok) throw new Error(r.erreur || "refus");
  if (!session || session.c !== c) throw new Error("code");
  estimes[nom] = r; garderListe("estime-" + nom, r); return r;
}
async function chargerEstime(nom){
  if (!session || !accesEstime() || !nom || !mesRestos().some(r => r.nom === nom)) return;
  await appelEstime(nom, {op:"lire"});
}
const choixEstime = nom => mesRestos().length < 2 ? "" : `<section class="card"><label for="est-resto"><b>Restaurant</b></label><select id="est-resto" style="margin-top:8px">${nom ? "" : `<option value="">Choisir le restaurant…</option>`}${mesRestos().map(r => `<option ${r.nom === nom ? "selected" : ""}>${esc(r.nom)}</option>`).join("")}</select></section>`;
function brancherChoixEstime(){ const s = $("#est-resto"); if (s) s.addEventListener("change", () => { estimeChoix = s.value; pageEstime(CONFIG.pages.estime); }); }
async function pageEstime(p){
  if (!session) return ecranConnexion();
  const nom = estimeResto(), ici = () => ecran === "page" && pageOuverte === "estime" && session && estimeResto() === nom;
  document.documentElement.style.setProperty("--c", couleur(nom));
  enTete(`${p.emoji} ${p.titre}`, nom || "Choisir le restaurant", "", "← Accueil");
  estimeSem = ""; estimeSaisie = {};
  try { const x = JSON.parse(localStorage.getItem(KEY_ESTIME)); if (x && x.c === session.c && x.s[nom]) estimeSaisie = x.s[nom]; } catch(e) {}
  if (!nom){ app.innerHTML = choixEstime(""); brancherChoixEstime(); scrollTo(0,0); return; }
  if (repEstime(nom)) dessinerEstime(); else app.innerHTML = `<section class="card"><div class="statut">⏳ Chargement…</div></section>`;
  scrollTo(0,0);
  const [r] = await Promise.allSettled([chargerEstime(nom), chargerObjectifs(), chargerCumul()]);
  if (!ici()) return;
  if (r.status === "rejected" && !repEstime(nom)){
    app.innerHTML = `${choixEstime(nom)}<section class="card"><div class="statut ko">⚠️ Page indisponible (${r.reason.message === "code" ? "code refusé" : "connexion ?"}).</div><button type="button" class="btn sec" id="re-estime">Réessayer</button></section>`;
    brancherChoixEstime(); $("#re-estime").addEventListener("click", () => ecranPage("estime")); return;
  }
  const f = document.activeElement, id = f && f.dataset ? f.dataset.est : "";   // saisie commencée pendant le chargement : on garde la case active
  dessinerEstime();
  if (id && $(`[data-est="${id}"]`)) $(`[data-est="${id}"]`).focus();
}
const montantEst = d => { const x = String((jourOuvert(d) ? estimeSaisie[d] : null) ?? (repEstime(estimeResto()).jours[d] ?? "")).trim().replace(/[\s\u00a0\u202f€]/g, "").replace(",", "."); return x === "" || !/^\d+(\.\d+)?$/.test(x) ? null : +x; };
const jourOuvert = d => !!repEstime(estimeResto()).peut && d > dateParDefaut() && d <= plusJours(lundiDe(dateParDefaut()), 13);   // de demain au dimanche de la semaine prochaine
const joursOuverts = lundi => semaineDe(lundi).filter(jourOuvert);
function garderSaisie(c, nom, saisie){   // brouillon gardé restaurant par restaurant
  try { let x = null; try { x = JSON.parse(localStorage.getItem(KEY_ESTIME)); } catch(e) {}
    localStorage.setItem(KEY_ESTIME, JSON.stringify({c, s: {...(x && x.c === c ? x.s : {}), [nom]: saisie}})); } catch(e) {}
}
/* Objectif restant d'un mois : objectif du siège − CA déjà réalisé ; puis ce qu'il restera une fois l'estimation retirée */
function resteDuMois(mois){
  const nom = estimeResto(), o = objectifs && objectifs[nom] ? objectifs[nom].jours : {}, r = (caJours && caJours[nom]) || {}, auj = dateParDefaut();
  const n = new Date(+mois.slice(0, 4), +mois.slice(5), 0).getDate(), jours = Array.from({length: n}, (_, i) => `${mois}-${String(i + 1).padStart(2, "0")}`);
  const objectif = jours.reduce((s, d) => s + (+o[d] || 0), 0), faits = jours.filter(d => r[d] !== undefined), avenir = jours.filter(d => r[d] === undefined && d >= auj);
  const estimes = avenir.filter(d => montantEst(d) !== null), realise = faits.reduce((s, d) => s + +r[d], 0), estime = estimes.reduce((s, d) => s + montantEst(d), 0);
  return {objectif, realise, au: faits[faits.length - 1] || "", manquants: jours.filter(d => r[d] === undefined && d < auj), estime, nbEstimes: estimes.length, autres: avenir.length - estimes.length, reste: objectif - realise, apres: objectif - realise - estime};
}
function blocsReste(){
  const nomMois = m => new Date(m + "-15T12:00").toLocaleDateString("fr-FR", {month:"long"}), jm = s => new Date(s + "T12:00").toLocaleDateString("fr-FR", {day:"numeric", month:"long"});
  return [...new Set(semaineDe(estimeSem).map(d => d.slice(0, 7)))].map(m => {
    const x = resteDuMois(m);
    if (!x.objectif) return `<section class="card"><h2>🎯 Objectif restant TTC, ${esc(nomMois(m))}</h2><div class="statut" style="margin:0">L'objectif de ${esc(nomMois(m))} n'est pas encore chargé par le siège.</div></section>`;
    const ligne = (l, val) => `<div><span>${l}</span><b>${val}</b></div>`;
    return `<section class="card est-reste"><small>Objectif restant TTC, ${esc(nomMois(m))}</small><strong>${x.reste > 0 ? eur(x.reste) : "Objectif atteint ✅"}</strong>
      <div class="est-lignes">${ligne("Objectif du mois TTC", eur(x.objectif))}${ligne(x.au ? `CA TTC réalisé au ${esc(jm(x.au))}` : "CA TTC réalisé", eur(x.realise))}
      ${x.nbEstimes ? ligne(`Estimé TTC sur ${x.nbEstimes} jour${x.nbEstimes > 1 ? "s" : ""} à venir`, eur(x.estime)) + ligne(x.autres ? `Restera à faire sur les ${x.autres > 1 ? x.autres + " autres jours" : "1 autre jour"}` : "Écart à l'objectif du mois", x.autres ? eur(Math.max(0, x.apres)) : signe(-x.apres) + " €") : ""}</div>
      ${x.manquants.length ? `<p class="aide">⚠️ CA non reçu : ${esc(x.manquants.map(jm).join(", "))}. Le restant est surestimé d'autant.</p>` : ""}</section>`;
  }).join("");
}
function dessinerEstime(){
  const nom = estimeResto(), estimeR = repEstime(nom), prochain = plusJours(lundiDe(dateParDefaut()), 7), cette = plusJours(prochain, -7);
  if (!estimeSem) estimeSem = joursOuverts(cette).some(d => estimeR.jours[d] === undefined) ? cette : prochain;
  const jours = semaineDe(estimeSem), ouverts = joursOuverts(estimeSem), ouverte = ouverts.length > 0, o = objectifs && objectifs[nom] ? objectifs[nom].jours : {}, r = (caJours && caJours[nom]) || {};
  app.innerHTML = `${choixEstime(nom)}<div id="est-haut"></div>
    <section class="card"><div class="seg" style="margin-bottom:12px">${[[cette, "Cette semaine"], [prochain, "Semaine prochaine"]].map(([l, t]) => `<button type="button" data-sem="${l}" class="${l === estimeSem ? "on" : ""}">${t}</button>`).join("")}</div>
      <h2>Semaine ${esc(periode({debut: jours[0], fin: jours[6]}))}</h2>
      ${ouverte && siegeReel() ? `<p class="aide" style="margin:-6px 0 10px">Saisie depuis le siège : elle remplace l'estimation de la direction.</p>` : ""}
      ${ouverte && ouverts.length < 7 ? `<p class="aide" style="margin:-6px 0 10px">🔒 Aujourd'hui et les jours passés ne sont plus modifiables.</p>` : ""}
      <form id="form-estime">${jours.map(d => `<div class="est-jour"><label for="est-${d}"><b>${esc(dateLongue(d))}</b><small>${o[d] !== undefined ? "Siège : " + eur(o[d]) + " TTC" : "Siège : pas d'objectif"}${r[d] !== undefined ? " · Réalisé : " + eur(r[d]) + " TTC" : ""}</small></label>
        ${jourOuvert(d) ? `<span class="est-champ"><input type="text" inputmode="decimal" id="est-${d}" data-est="${d}" value="${esc(estimeSaisie[d] ?? estimeR.jours[d] ?? "")}" placeholder="0" autocomplete="off"><i>€ TTC</i></span>` : `<b class="est-lu">${estimeR.jours[d] === undefined ? "—" : eur(estimeR.jours[d])}</b>`}</div>`).join("")}
        <div class="calc" id="est-total"></div>
        ${ouverte ? `<p class="aide" id="est-manque"></p><button type="submit" class="btn" id="est-ok" style="margin-top:10px">Enregistrer l'estimation</button>`
          : `<p class="aide">${estimeR.peut ? "Semaine terminée : l'estimation n'est plus modifiable." : "Lecture seule : la saisie est réservée à la direction du restaurant."}</p>`}
        <div class="statut" id="est-statut" hidden style="margin:12px 0 0"></div>
      </form></section>`;
  brancherChoixEstime();
  app.querySelectorAll("[data-sem]").forEach(b => b.addEventListener("click", () => { estimeSem = b.dataset.sem; dessinerEstime(); }));
  app.querySelectorAll("[data-est]").forEach(i => i.addEventListener("input", () => {
    estimeSaisie[i.dataset.est] = i.value;
    garderSaisie(session.c, nom, estimeSaisie);
    $("#est-statut").hidden = true; majEstime();
  }));
  $("#form-estime").addEventListener("submit", e => { e.preventDefault(); enregistrerEstime(); });
  majEstime();
}
function majEstime(){
  const jours = semaineDe(estimeSem), o = objectifs && objectifs[estimeResto()] ? objectifs[estimeResto()].jours : {}, m = jours.map(montantEst), manque = joursOuverts(estimeSem).filter(d => montantEst(d) === null).length;
  const siege = jours.every(d => o[d] !== undefined) ? jours.reduce((s, d) => s + +o[d], 0) : null;
  $("#est-haut").innerHTML = blocsReste();
  $("#est-total").innerHTML = `<div><b>${m.every(x => x === null) ? "—" : eur(m.reduce((s, x) => s + (x || 0), 0))}</b><span>Total estimé TTC</span></div><div><b>${siege === null ? "—" : eur(siege)}</b><span>Total siège TTC</span></div>`;
  if ($("#est-ok")){ $("#est-ok").disabled = manque > 0; $("#est-manque").textContent = manque ? `Encore ${manque} jour${manque > 1 ? "s" : ""} à remplir (0 si le restaurant est fermé).` : ""; }
}
async function enregistrerEstime(){
  const lundi = estimeSem, montants = Object.fromEntries(joursOuverts(lundi).map(d => [d, montantEst(d)])), b = $("#est-ok"), c = session.c, nom = estimeResto(), saisie = estimeSaisie;
  if (Object.values(montants).includes(null) || b.disabled) return;
  b.disabled = true; b.textContent = "Enregistrement…";
  let msg = "✅ Estimation enregistrée.", ok = true;
  try {
    await appelEstime(nom, {op:"enregistrer", jours: montants});
    semaineDe(lundi).forEach(d => delete saisie[d]);
    garderSaisie(c, nom, saisie);
  } catch(e) { ok = false; msg = {code: "⚠️ Code refusé.", "accès refusé": "⚠️ Ce code ne permet pas de saisir l'estimation.", semaine: "⚠️ Un des jours n'est plus modifiable : rouvrir la page."}[e.message] || "⚠️ Pas enregistré (connexion ?). Les montants sont gardés ici : réessayer."; }
  if (ecran !== "page" || pageOuverte !== "estime" || !session || estimeResto() !== nom) return;   // autre restaurant choisi entre-temps
  dessinerEstime();
  const st = $("#est-statut"); st.hidden = false; st.className = "statut " + (ok ? "ok" : "ko"); st.textContent = msg;
}
/* Point hebdo : les 4 CA TTC de la semaine, jour par jour. N-1 = même jour de semaine, 364 jours plus tôt. null si aucune donnée. */
function referencesHebdo(x){
  if (!accesEstime() || !x.restaurant || !x.debut || !x.fin) return null;
  if (!estimesDemandes[x.restaurant]){ estimesDemandes[x.restaurant] = 1; chargerEstime(x.restaurant).then(() => { if (type === "hebdo") maj(); }).catch(() => {}); }
  const jours = []; for (let d = x.debut; d <= x.fin && jours.length < 7; d = plusJours(d, 1)) jours.push(d);
  const o = objectifs && objectifs[x.restaurant] ? objectifs[x.restaurant].jours : {}, r = (caJours && caJours[x.restaurant]) || {}, e = repEstime(x.restaurant) || {jours: {}, n1: {}};
  const prendre = (src, dec) => jours.map(d => { const y = src[dec ? plusJours(d, dec) : d]; return y === undefined ? null : +y; });
  return {jours, lignes: [["Réalisé", prendre(r)], ["N-1", prendre(e.n1, -364)], ["Estimé siège", prendre(o)], ["Estimé directeur", prendre(e.jours)]]};
}
const totalRef = l => l.every(x => x === null) ? "—" : eur(l.reduce((s, x) => s + (x || 0), 0)) + (l.includes(null) ? "*" : "");
function blocReferences(x){
  const s = referencesHebdo(x); if (!s) return "";
  const c = y => y === null ? "—" : Math.round(y).toLocaleString("fr-FR");
  return `<p class="cumul-note" style="margin-top:14px"><b>CA TTC de la semaine, jour par jour (€)</b></p><div class="est-table"><table><thead><tr><th></th>${s.lignes.map(l => `<th>${esc(l[0])}</th>`).join("")}</tr></thead>
    <tbody>${s.jours.map((d, i) => `<tr><th>${esc(new Date(d + "T12:00").toLocaleDateString("fr-FR", {weekday:"short", day:"numeric"}))}</th>${s.lignes.map(l => `<td>${c(l[1][i])}</td>`).join("")}</tr>`).join("")}
    <tr class="tot"><th>Total</th>${s.lignes.map(l => `<td>${totalRef(l[1]).replace(" €", "")}</td>`).join("")}</tr></tbody></table></div>${s.lignes.some(l => l[1].includes(null)) ? `<p class="cumul-note">— = pas de donnée ce jour-là ; * = total incomplet.</p>` : ""}`;
}

