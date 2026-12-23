/* ---------- Demandes (groupe, achat) : ajout dans le fichier du restaurant (via le script) ---------- */
let demandeEnCours = null;
function donneesDemande(){
  const c = calculs(), t = x => String(x ?? "").trim();
  if (type === "achat") return {chef: t(v.chef), plat: t(v.plat), produit: t(v.produit), precisions: t(v.precisions),
    volume: t(v.volume), urgence: v.urgence?.r || "", commentaire: t(v.commentaire)};
  return {contact: v.contact?.r || "", groupe: t(v.societe), nom: t(v.nom),
    telephone: t(v.tel), mail: t(v.mail), date_event: v.date_event, horaire: heure(v.horaire), pax: +v.pax || "",
    budget: +v.budget || "", montant: c.montant || "", commentaire: t(v.commentaire)};
}
function enregistrerDemande(msg){
  const st = $("#statut");
  if (!demandeEnCours || demandeEnCours.message !== msg){
    demandeEnCours = {action: type, id: Date.now().toString(36) + Math.random().toString(36).slice(2,7), code: session ? session.c : "", message: msg,
      restaurant: v.restaurant, date_demande: v.date, ...donneesDemande()};
    if (CONFIG.baseDemandes) demandeEnCours.base = CONFIG.baseDemandes;
  }
  const fichier = `« ${envoi().fichier} – ${v.restaurant} »`;
  st.hidden = false; st.className = "statut"; st.textContent = "⏳ Enregistrement de la demande…";
  $("#nouveau").disabled = true;
  const fini = (ok, texte) => {
    $("#nouveau").disabled = false;
    st.className = "statut " + (ok ? "ok" : "ko"); st.textContent = texte;
    if (!ok){ const b = document.createElement("button"); b.className = "btn sec"; b.style.marginTop = "8px"; b.textContent = "Réessayer";
      b.onclick = () => enregistrerDemande(msg); st.appendChild(b); }
  };
  if (!CONFIG.urlGroupes){   // prototype sans script : simulation
    setTimeout(() => fini(true, `🧪 Simulation : la demande serait ajoutée en bas de ${fichier}. Rien n'a été écrit.`), 700);
    return;
  }
  fetch(CONFIG.urlGroupes, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body: JSON.stringify(demandeEnCours)})
    .then(r => r.json()).then(r => {
      if (!r.ok) throw new Error(r.erreur || "refus");
      fini(true, `✅ Demande ${r.numero ? r.numero + " " : ""}ajoutée dans ${r.fichier ? "« " + r.fichier + " »" : fichier}${r.ligne ? " (ligne " + r.ligne + ")" : ""}`);
    }).catch(e => fini(false, e.message === "code" ? "⚠️ Code du restaurant refusé. " : "⚠️ Pas encore enregistrée (connexion ?). "));
}

