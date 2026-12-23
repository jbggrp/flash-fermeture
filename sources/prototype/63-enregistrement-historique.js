/* ---------- Enregistrement dans l'historique (Google Sheet) ---------- */
let envoiEnCours = null;
function enregistrer(msg){
  const st = $("#statut");
  if (!CONFIG.urlScript){ st.hidden = true; return; }
  if (CONFIG.prototype){ st.hidden = false; st.className = "statut"; st.textContent = "🧪 Prototype : ce récap n'est pas enregistré dans l'historique."; return; }
  const c = calculs();
  if (!envoiEnCours || envoiEnCours.message !== msg){
    const e = {id: Date.now().toString(36) + Math.random().toString(36).slice(2,7), type: envoi().titre, message: msg,
      restaurant: v.restaurant, date: v.date, manager: v.manager,
      ca_total: c.ca, couverts: c.cv, couvert_moyen: Math.round(c.cm*100)/100,
      ecart_objectif: type === "fermeture" ? Math.round(c.ecart) : ""};
    champs.forEach(f => {
      if (f.id in e) return;
      if (!visible(f)) { e[f.id] = ""; return; }
      if (f.type === "photo") { e[f.id] = "photo jointe"; return; }
      const x = v[f.id];
      e[f.id] = x && typeof x === "object" ? (x.r + (x.d && x.r === f.detailSi ? " : " + x.d : "")) : x;
    });
    envoiEnCours = e;
  }
  st.hidden = false; st.className = "statut"; st.textContent = "⏳ Enregistrement dans l'historique…";
  fetch(CONFIG.urlScript, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body: JSON.stringify(envoiEnCours)})
    .then(r => r.json()).then(r => {
      if (!r.ok) throw new Error(r.erreur || "refus");
      st.className = "statut ok"; st.textContent = "✅ Enregistré dans l'historique";
    }).catch(() => {
      st.className = "statut ko"; st.textContent = "⚠️ Pas encore enregistré (connexion ?). ";
      const b = document.createElement("button"); b.className = "btn sec"; b.style.marginTop = "8px"; b.textContent = "Réessayer";
      b.onclick = () => enregistrer(msg); st.appendChild(b);
    });
}

