/* ---------- Évaluations mensuelles ---------- */
function evaluations(sansAppel){
  if (!session) return deconnecter();
  ecran = "evals"; barre(false); cible = null; modif = false; afficherStatut("");
  if (session.depuisSiege) { document.querySelector('meta[name=theme-color]').content = "#212221"; document.documentElement.style.setProperty("--c", "#212221"); }
  if (session.comme) enTete("📝 Évaluations mensuelles", session.comme.nom, "Aperçu · consultation seulement", "← Bureau");
  else if (session.depuisSiege) enTete("📝 Évaluations mensuelles", "Groupe JBG", "Fiches mensuelles du bureau", "← Bureau");
  else enTete("📝 Évaluations mensuelles", session.nom, "Mon dossier", "← Bureau");
  const m0 = profil(), equipe = m0.equipe || [];
  let h = `<section class="card"><h2>Mois</h2><div class="mois">${listeMois().map(m => `<button type="button" data-m="${m}" class="${m===mois?"on":""}">${libelleMois(m)}</button>`).join("")}</div></section>`;
  if (m0.fiche) h += `<section class="card"><h2>📝 Ma fiche mensuelle</h2><p class="intro">Remplis ta partie, puis envoie-la à ${esc(m0.responsable || "ton responsable")}. Il complète la sienne et le PDF final est créé.</p>
      <div class="tuiles"><button type="button" class="tuile" data-p="${esc(m0.nom)}"><span><b>${esc(libelleMois(mois))}</b><small>${esc(titreFiche(m0.fiche))}</small></span><span class="avance" data-etat="${esc(m0.nom)}">…</span></button></div></section>`;
  if (equipe.length) h += `<section class="card"><h2>👥 ${m0.siege ? "Toutes les fiches" : "Mon équipe"}</h2><p class="intro">${m0.siege ? "Consultation seulement : ouvre une fiche pour la lire ou récupérer son PDF." : "Quand une personne a envoyé sa partie, ouvre sa fiche pour compléter la tienne et créer le PDF."}</p>
      <div class="tuiles">${equipe.map(a => `<button type="button" class="tuile" data-p="${esc(a.nom)}"><span><b>${esc(a.nom)}</b><small>${esc(titreFiche(a.fiche))}${a.responsable && m0.siege ? " · resp. " + esc(a.responsable) : ""}</small></span><span class="avance" data-etat="${esc(a.nom)}">…</span></button>`).join("")}</div></section>`;
  if (m0.siege) h += `<section class="card"><h2>🗂️ Historique des fiches</h2><p class="intro">Choisis une personne pour voir toutes ses fiches.</p>
      <div class="tuiles"><button type="button" class="tuile" id="histo"><span><b>Historique par personne</b><small>${equipe.length} personne${equipe.length > 1 ? "s" : ""}</small></span><span class="etat">›</span></button></div></section>`;
  h = `<section class="card retard" id="retard" hidden></section>` + h;
  if (!m0.fiche && !equipe.length) h += `<section class="card"><p class="intro" style="margin:0">${session.charge ? "Aucune fiche à remplir pour l'instant." : "Chargement…"}</p></section>`;
  app.innerHTML = h;
  app.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => { mois = b.dataset.m; evaluations(); }));
  app.querySelectorAll("[data-p]").forEach(b => b.addEventListener("click", () => {
    const n = b.dataset.p; cible = n === m0.nom ? {nom: n, fiche: m0.fiche} : equipe.find(a => a.nom === n); ouvrirFiche(); }));
  if ($("#histo")) $("#histo").addEventListener("click", ecranHisto);
  scrollTo(0, 0);
  if (session.etats && session.etats.mois === mois) etatsAccueil(session.etats.etats);   // états préchargés : affichés tout de suite
  if (session.retard) blocRetard(session.retard);
  if (sansAppel === true) return;
  chargerRetard();
  // un seul appel : équipe à jour + état des fiches du mois
  const vu = mois;
  appel("connexion", {mois}).then(r => {
    if (!r.ok){ if (r.erreur === "code") deconnecter(); return; }
    if (ecran !== "evals" || vu !== mois) return;
    const avant = JSON.stringify([session.fiche, session.equipe, session.charge]);
    ["nom", "fiche", "responsable", "siege", "equipe"].forEach(k => session[k] = r[k]); session.charge = true;
    try { localStorage.setItem(CLE_SESSION, JSON.stringify(session)); } catch(e) {}
    session.etats = {mois: vu, etats: r.etats || {}};
    try { localStorage.setItem(CLE_SESSION, JSON.stringify(session)); } catch(e) {}
    if (JSON.stringify([session.fiche, session.equipe, session.charge]) !== avant) { evaluations(true); return etatsAccueil(r.etats); }
    etatsAccueil(r.etats);
  }).catch(() => app.querySelectorAll("[data-etat]").forEach(e => e.textContent = ""));
}
function etatsAccueil(etats){
  app.querySelectorAll("[data-etat]").forEach(e => { e.innerHTML = pastilleEtat((etats || {})[e.dataset.etat] || "", e.dataset.etat === profil().nom); });
}

/* ---------- Fiches des mois passés pas encore finalisées (ex. novembre, même pas commencée) ---------- */
function chargerRetard(){
  const liste = moisPasses(); if (!liste.length) return;
  Promise.all(liste.map(m => appel("etat", {mois: m}).then(r => r.ok ? [m, r.etats || {}] : null)))
    .then(res => { if (res.some(x => !x)) return; session.retard = Object.fromEntries(res);
      try { localStorage.setItem(CLE_SESSION, JSON.stringify(session)); } catch(e) {}
      if (ecran === "evals") blocRetard(session.retard); })
    .catch(() => {});
}
function blocRetard(parMois){
  const el = $("#retard"); if (!el) return;
  const gens = [...(profil().fiche ? [{nom: profil().nom, fiche: profil().fiche}] : []), ...(profil().equipe || [])];
  const items = [];
  moisPasses().forEach(m => { const etats = parMois[m]; if (!etats) return;
    gens.forEach(a => { const st = etats[a.nom] || ""; if (st !== "finalisée") items.push({m, a, st}); }); });
  if (!items.length){ el.hidden = true; el.innerHTML = ""; return; }
  el.hidden = false;
  el.innerHTML = `<h2>⏰ Mois passés à terminer <span class="etat en">${items.length}</span></h2><p class="intro">${profil().siege ? "Fiches des mois précédents pas encore finalisées (consultation)." : "Fiches des mois précédents pas encore finalisées, même si elles n'ont pas été commencées."}</p>
    <div class="tuiles">${items.map(({m, a, st}) => {
      return `<button type="button" class="tuile" data-rm="${esc(m)}" data-rp="${esc(a.nom)}"><span><b>${esc(a.nom === profil().nom ? "Ma fiche" : a.nom)} · ${esc(libelleMois(m))}</b><small>${esc(titreFiche(a.fiche))}</small></span><span class="avance">${pastilleEtat(st, a.nom === profil().nom)}</span></button>`; }).join("")}</div>`;
  el.querySelectorAll("[data-rm]").forEach(b => b.addEventListener("click", () => {
    const n = b.dataset.rp; mois = b.dataset.rm; cible = gens.find(a => a.nom === n); ouvrirFiche(); }));
}

/* ---------- Historique par personne (compte siège) ---------- */
function ecranHisto(){
  ecran = "histo"; barre(false); cible = null;
  enTete("Flash JBG · Bureau", "Historique", "Choisis une personne", "← Évaluations");
  const liste = [...(session.equipe || [])].sort((a, b) => a.nom.localeCompare(b.nom));
  app.innerHTML = `<section class="card"><h2>👤 Personnes</h2><div class="tuiles">${liste.map(a => `<button type="button" class="tuile" data-hp="${esc(a.nom)}"><span><b>${esc(a.nom)}</b><small>${esc(nomFiche(a.fiche) + " · " + titreFiche(a.fiche))}</small></span><span class="etat">›</span></button>`).join("")}</div></section>`;
  app.querySelectorAll("[data-hp]").forEach(b => b.addEventListener("click", () => histoPersonne(liste.find(a => a.nom === b.dataset.hp))));
  scrollTo(0, 0);
}
async function histoPersonne(a){
  ecran = "histo-p"; cible = a;
  enTete("Historique", a.nom, titreFiche(a.fiche), "← Personnes");
  app.innerHTML = `<section class="card"><p class="intro" style="margin:0">Chargement…</p></section>`;
  const encore = () => ecran === "histo-p" && cible === a;   // toujours sur cet écran ?
  let r; try { r = await appel("lire", {personne: a.nom, mois: moisParDefaut()}); } catch(e) { if (encore()) ecranErreur(() => histoPersonne(a)); return; }
  if (!encore()) return;
  if (!r.ok){ app.innerHTML = `<section class="card"><div class="statut ko">Erreur : ${esc(r.erreur)}</div></section>`; return; }
  const h = (r.historique || []).filter(x => x.mois >= DEBUT_FICHES);
  // les mois passés sans fiche apparaissent aussi (« À remplir »)
  [moisParDefaut(), ...moisPasses()].forEach(m => { if (m >= DEBUT_FICHES && !h.some(x => x.mois === m)) h.push({mois: m, statut: ""}); });
  h.sort((x, y) => x.mois < y.mois ? 1 : -1);
  app.innerHTML = `<section class="card"><h2>🗂️ Fiches de ${esc(a.nom)}</h2>${h.length ? `<div class="hist">${h.map(x => { const [t] = etatPour(x.statut, false);
      return `<a href="#" data-hm="${esc(x.mois)}">${esc(libelleMois(x.mois))}<span>${x.statut === "finalisée" ? partiesFaites(x.statut) + " · Voir / envoyer le PDF ›" : partiesFaites(x.statut) + " · " + esc(t) + " ›"}</span></a>`; }).join("")}</div>` : `<p class="intro" style="margin:0">Aucune fiche pour l'instant.</p>`}</section>`;
  app.querySelectorAll("[data-hm]").forEach(l => l.addEventListener("click", e => { e.preventDefault(); mois = l.dataset.hm; ouvrirFiche(); }));
  scrollTo(0, 0);
}


