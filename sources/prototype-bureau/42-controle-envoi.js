/* ---------- Contrôle de complétude ---------- */
function manquants(){
  const m = [], A = fiche.apprenti, T = fiche.tuteur, plein = v => String(v ?? "").trim() !== "";
  if (!resp()){ if (!plein(A.commentaire)) m.push("f-com"); if (!signe("apprenti")) m.push("f-sa"); return m; }
  if (!plein(T.tuteurNom)) m.push("f-tnom"); if (!plein(T.datePoint)) m.push("f-tdate"); if (!plein(T.prochainRdv)) m.push("f-trdv");
  objectifs(cible.fiche).forEach(o => {
    const n = T.notes[o.n] || {}, trous = (o.texte.match(/___/g) || []).length, v = T.valeurs[o.n] || [];
    if (!n.r || (n.r !== "Atteint" && !plein(n.c)) || Array.from({length: trous}).some((_, k) => !plein(v[k]))) m.push("o-" + o.n);
  });
  [["forts","f-t-forts"],["ameliorer","f-t-amel"],["prioritaires","f-t-prio"]].forEach(([k, id]) => { if (!plein(T[k])) m.push(id); });
  if (!plein(A.commentaire)) m.push("f-acom"); if (!T.appreciation) m.push("f-appr");
  if (!signe("apprenti")) m.push("f-sa"); if (!signe("tuteur")) m.push("f-st");
  return m;
}
function maj(){
  if (ecran !== "fiche") return;
  sauverLocal();
  const R = resp(), fini = statut === "finalisée", edition = !lecture() && (!fini || (R && modif));
  barre(edition);
  if (!edition) return;
  const m = manquants(), total = R ? objectifs(cible.fiche).length + 9 : 2, ok = Math.max(0, total - m.length);
  app.querySelectorAll(".manque").forEach(x => x.classList.remove("manque"));
  m.forEach(id => { const el = document.getElementById(id); if (el) el.classList.add("manque"); });
  document.querySelectorAll("[data-cpt]").forEach(c => { const sec = c.closest("section"), objs = sec.querySelectorAll(".obj"), r = [...objs].filter(o => !o.classList.contains("manque")).length;
    c.textContent = r === objs.length ? "✓ Complet" : `${r} / ${objs.length}`; c.classList.toggle("fini", r === objs.length); });
  $("#pg").style.width = (ok / total * 100) + "%"; $("#compte").textContent = `${ok} / ${total}`;
  $("#reste").textContent = m.length ? `Encore ${m.length} élément${m.length>1?"s":""} à remplir` : "Tout est rempli 👍";
  $("#valider").textContent = R ? "Valider et créer le PDF" : (statut === "envoyée" ? "Renvoyer à mon responsable" : "Envoyer à mon responsable");
  $("#valider").disabled = m.length > 0;
}

/* ---------- Enregistrer / envoyer / valider ---------- */
function afficherStatut(t, ton){ const s = $("#statut"); s.hidden = !t; s.className = "statut " + (ton || ""); s.textContent = t || ""; }
$("#brouillon").addEventListener("click", async () => {
  prendreSignatures(); afficherStatut("⏳ Enregistrement…");
  try { const r = await appel("enregistrer", {personne: cible.nom, mois, donnees: fiche});
    afficherStatut(r.ok ? "✅ Enregistré : tu peux reprendre plus tard" : "⚠️ " + r.erreur, r.ok ? "ok" : "ko"); if (r.ok && r.statut) statut = r.statut; }
  catch(e) { afficherStatut("⚠️ Pas de connexion : gardé sur cet appareil", "ko"); }
});
$("#valider").addEventListener("click", async () => {
  if (manquants().length) { document.body.classList.add("miss"); return; }
  const b = $("#valider"); b.disabled = true; prendreSignatures();
  if (!resp()){
    afficherStatut("⏳ Envoi…");
    fiche.apprenti.envoyeLe = new Date().toISOString();
    try { const r = await appel("envoyer", {personne: cible.nom, mois, donnees: fiche});
      if (!r.ok) throw new Error(r.erreur);
      try { localStorage.removeItem(cleLocale()); } catch(e) {}
      statut = r.statut || "envoyée"; b.disabled = false; rendu(); scrollTo(0, 0);
      afficherStatut("✅ Envoyé à " + (session.responsable || "ton responsable"), "ok"); setTimeout(() => afficherStatut(""), 4000); }
    catch(e) { afficherStatut("⚠️ Pas envoyé (" + (e.message || "connexion") + "). Réessaie.", "ko"); b.disabled = false; }
    return;
  }
  afficherStatut("⏳ Création du PDF et rangement dans le dossier…");
  try {
    const f = fichierPdf();
    const pdf = await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(",")[1]); fr.readAsDataURL(f); });
    const r = await appel("finaliser", {personne: cible.nom, mois, donnees: fiche, pdf, nomPdf: f.name});
    if (!r.ok) throw new Error(r.erreur);
    try { localStorage.removeItem(cleLocale()); } catch(e) {}
    statut = "finalisée"; modif = false;
    const h = historique.find(x => x.mois === mois); if (h) h.statut = "finalisée"; else historique.unshift({mois, statut: "finalisée"});
    b.disabled = false; afficherStatut(""); rendu(); scrollTo(0, 0);
  } catch(e) { afficherStatut("⚠️ Pas enregistré (" + (e.message || "connexion") + "). Réessaie.", "ko"); b.disabled = false; }
});
$("#retour").addEventListener("click", () => ecran === "visite" && visiteDepuis === "visites" ? ecranVisites()
  : (ecran === "visite" && visiteDepuis === "siege") || (ecran === "visites" && session.depuisSiege && location.hash) ? location.replace(ecran === "visites" ? "../#historique" : "../")
  : ecran === "visites" ? accueil() : ecran === "histo-p" ? ecranHisto() : ecran === "accueil" ? deconnecter() : ecran === "evals" || ecran === "todo" || ecran === "visite" || ecran.startsWith("achat") ? accueil() : evaluations());

