
/* ---------- Codes d'accès (31/12/2026) : tuile d'Administratif, siège et direction d'exploitation seulement ----------
   Dépôt public : aucun code ici. Le script vérifie le code siège, puis envoie le document à jour rangé dans le Drive.
   Rien n'est gardé sur l'appareil : le document est relu à chaque ouverture. */
const voitCodes = () => siegePublie();
function pageCodes(p){
  if (!voitCodes()) return accueil();
  app.innerHTML = `<section class="card"><h2>${esc(p.emoji + " " + p.titre)}</h2>
      <p class="aide" style="margin:0 0 12px">Restaurants, direction, associé, siège et bureau : tous les codes dans un seul document, toujours la dernière version du Drive. Visible du siège et du directeur d'exploitation seulement.</p>
      <div class="statut" id="codes-statut" hidden></div>
      <button type="button" class="btn" id="codes-ouvrir">Ouvrir les codes</button></section>`;
  $("#codes-ouvrir").addEventListener("click", e => ouvrirCodes(e.currentTarget));
  scrollTo(0,0);
}
async function ouvrirCodes(b){
  const fen = window.open("", "_blank"), c = session.c, st = $("#codes-statut");   // fenêtre ouverte tout de suite (sinon le navigateur la bloque)
  const dire = (texte, ko) => { st.hidden = false; st.className = "statut" + (ko ? " ko" : ""); st.textContent = texte; };
  b.disabled = true; dire("⏳ Ouverture du document…");
  try {
    const r = await fetch(CONFIG.urlContacts, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body: JSON.stringify({action:"codes", code: c})}).then(x => x.json());
    if (!r.ok) throw new Error(r.erreur || "refus");
    if (!session || session.c !== c) throw new Error("code");
    const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(r.pdf), x => x.charCodeAt(0))], {type: "application/pdf"}));
    if (fen) fen.location.href = url;
    else { const a = document.createElement("a"); a.href = url; a.download = r.nom; a.click(); }
    setTimeout(() => URL.revokeObjectURL(url), 60e3);
    dire("Document du " + r.date);
  } catch(e) {
    if (fen) fen.close();
    dire(e.message === "code" ? "⚠️ Accès refusé : réservé au siège." : e.message === "document" ? "⚠️ Document des codes introuvable dans le dossier ADMIN du Drive." : "⚠️ Document indisponible (connexion ?). Réessayer.", true);
  }
  b.disabled = false;
}
