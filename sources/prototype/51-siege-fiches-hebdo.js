/* ---------- Historique des fiches « Point hebdo » (compte siège) ---------- */
let fichesHebdo = null, filtreHebdo = "";
async function ecranHistoHebdo(recharger = true){
  if (!session) return ecranConnexion();
  type = null; ecran = "histo-hebdo"; document.body.className = "choix-recap";
  document.documentElement.style.setProperty("--c", couleur(""));
  enTete("🗂️ Fiches hebdo", "Groupe JBG", "Toutes les fiches de point hebdo créées", "← Historique");
  if (recharger){
    if (!fichesHebdo) fichesHebdo = lireListe(nomHebdo());
    const ici = () => ecran === "histo-hebdo";
    const avant = !!fichesHebdo;
    if (!avant) app.innerHTML = `<section class="card"><div class="statut">⏳ Chargement de l'historique…</div></section>`;
    const maj = (async () => {
      if (!CONFIG.urlGroupes) throw new Error("script");
      return rafraichirHebdo();
    })();
    if (avant){   // on affiche la copie tout de suite, la mise à jour arrive en silence
      maj.then(change => { if (change && ici()) ecranHistoHebdo(false); }).catch(() => {});
    } else {
      try { await maj; } catch(e) {
        if (!ici()) return;
        app.innerHTML = `<section class="card"><div class="statut ko">⚠️ Historique indisponible (${e.message === "code" ? "code refusé" : "connexion ?"}).</div>
          <button type="button" class="btn sec" id="re-histo">Réessayer</button></section>`;
        $("#re-histo").addEventListener("click", () => ecranHistoHebdo());
        return;
      }
      if (!ici()) return;
    }
  }
  if (!fichesHebdo) return ecranHistoHebdo();
  const liste = fichesHebdo.filter(f => mesRestos().some(r => r.nom === f.restaurant) && (!filtreHebdo || f.restaurant === filtreHebdo));
  const quand = x => { const d = new Date(x); return isNaN(d) ? "" : `créée le ${d.toLocaleDateString("fr-FR", {day:"2-digit", month:"2-digit", year:"numeric"})} à ${d.toLocaleTimeString("fr-FR", {hour:"2-digit", minute:"2-digit"}).replace(":", "h")}`; };
  app.innerHTML = `<section class="card"><h2>Fiches créées <small style="color:var(--mute);font-weight:500">(${liste.length})</small></h2>
    ${directeur() ? "" : `<div class="filtres">${["", ...CONFIG.hebdo.restaurants.filter(r => mesRestos().some(x => x.nom === r))].map(r => `<button type="button" data-filtre="${esc(r)}" class="${r === filtreHebdo ? "on" : ""}">${esc(r || "Tous")}</button>`).join("")}</div>`}
    <div class="fiches">${liste.length ? liste.map((f, i) => `<div class="fiche" style="--t:${couleur(f.restaurant)}"><div>
        <b>${esc(f.restaurant)}</b><small>${esc(periode(f.donnees || {}))}</small><small>${esc(f.manager)} · ${esc(quand(f.cree))}</small></div>
        <button type="button" data-pdf="${i}">📄 PDF</button></div>`).join("") : `<div class="statut">Aucune fiche pour l'instant.</div>`}</div>
    <div id="histo-statut" class="statut" hidden style="margin-top:12px"></div></section>`;
  app.querySelectorAll("[data-filtre]").forEach(b => b.addEventListener("click", () => { filtreHebdo = b.dataset.filtre; ecranHistoHebdo(false); }));
  app.querySelectorAll("[data-pdf]").forEach(b => b.addEventListener("click", () => ouvrirPdfHisto(liste[+b.dataset.pdf])));
  scrollTo(0,0);
}
async function ouvrirPdfHisto(f){
  const st = $("#histo-statut"); st.hidden = false; st.className = "statut"; st.textContent = "⏳ Création du PDF…";
  try {
    if (!window.jspdf) await chargerScript("lib/jspdf.umd.min.js");
    if (!window.jspdf.jsPDF.API.autoTable) await chargerScript("lib/jspdf.plugin.autotable.min.js");
    const d = {...(f.donnees || {}), restaurant: f.restaurant, manager: f.manager};
    const blob = dessinerHebdo(d, f.cree), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = nomPdf(d); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    st.className = "statut ok"; st.textContent = "✅ PDF ouvert / téléchargé : " + f.restaurant + ", " + periode(d);
  } catch(e) { st.className = "statut ko"; st.textContent = "⚠️ Le PDF n'a pas pu être créé. Réessaie."; }
}

