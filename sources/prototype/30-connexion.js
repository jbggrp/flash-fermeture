/* ---------- Écran 1 : code du restaurant ---------- */
function ecranConnexion(msg){
  document.body.className = "connexion";
  document.documentElement.style.setProperty("--c", "#212221");
  enTete("Flash JBG", "Groupe JBG", "", false);
  app.innerHTML = `<section class="card login"><h2>🔑 Ton code</h2>
    <p>Entre le code à 4 chiffres de ton restaurant${CONFIG.urlGroupes ? ", ou ton code personnel si tu es au bureau" : ""}. Tu ne le tapes qu'une fois sur cet appareil.</p>
    <form id="form-login" class="stack">
      <input type="text" id="code-resto" autocomplete="off" autocapitalize="characters" placeholder="Code" aria-label="Code" maxlength="12">
      <div class="statut ko" id="login-err" ${msg?"":"hidden"}>${esc(msg||"")}</div>
      <button class="btn" type="submit">Entrer</button>
    </form></section>`;
  $("#form-login").addEventListener("submit", async e => {
    e.preventDefault();
    const code = $("#code-resto").value; if (!code.trim()) return;
    $("#form-login button").disabled = true; $("#form-login button").textContent = "Vérification…";
    let r = null;
    try { r = await fetch(CONFIG.urlScript + "?connexion=" + encodeURIComponent(code.trim().toUpperCase())).then(x => x.json()); }
    catch(err) { return ecranConnexion("Pas de connexion internet. Réessaie dans un instant."); }
    if ((!r || !r.ok) && CONFIG.urlGroupes){
      // pas un code de restaurant : peut-être le code personnel d'une personne du bureau
      try {
        const b = await fetch(CONFIG.urlGroupes, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body: JSON.stringify({action: "bureau", op: "connexion", code: code.trim()})}).then(x => x.json());
        if (b && b.ok){ delete b.ok; localStorage.setItem("flash-jbg-proto-bureau", JSON.stringify({c: code.trim(), ...b})); return location.replace("bureau/"); }
      } catch(err) {}
    }
    if (!r || !r.ok) return ecranConnexion("Code incorrect.");
    if (accesRetire(r.restaurant)) return ecranConnexion("Ce restaurant n'est pas disponible dans l'application pour le moment.");
    session = {c: code.trim().toUpperCase(), resto: r.restaurant};
    if (versEquipes()) return;
    try { localStorage.setItem("flash-jbg-proto-session", JSON.stringify(session)); } catch(err) {}
    accueil(); chargerObjectifs(); chargerCumul(); chargerEstimeHebdo();
  });
}
function deconnecter(){ codeSiege = ""; try { localStorage.removeItem("flash-jbg-proto-code"); } catch(e) {} vueComme = ""; vueQui = null; utilisateursVus = null; contactsControle = null; estimes = {}; estimesDemandes = {}; estimeChoix = ""; session = null; objectifs = null; caJours = null; try { localStorage.removeItem("flash-jbg-proto-objectifs"); localStorage.removeItem("flash-jbg-proto-cajours"); } catch(e) {} try { localStorage.removeItem("flash-jbg-proto-session"); } catch(e) {} oublierListes(); cacheVider(); historique = []; contactsAnnuaire = null; fichesHebdo = null; fichesRecap = null; type = null; ecranConnexion(); }

