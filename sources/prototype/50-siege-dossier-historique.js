/* ---------- Siège : dossier « Historique » (Léo 18/12) = historique des Flash + Fiches hebdo + Fiches bureau ---------- */
function ecranDossierHisto(){
  if (!session) return ecranConnexion();
  type = null; ecran = "dossier-histo"; document.body.className = "accueil";
  document.documentElement.style.setProperty("--c", couleur(""));
  enTete("🗂️ Historique", associe() ? nomAssocie() : "Groupe JBG", "Tout ce qui a été envoyé et rempli", "← Accueil");
  app.innerHTML = `<div class="apps">
      <button type="button" class="appli" id="h-flash"><span class="ic">⚡</span><b>Flash</b><small>Tous les envois des restaurants</small></button>
      ${CONFIG.accueil.applis.includes("hebdo") ? `<button type="button" class="appli" id="t-histo-hebdo"><span class="ic">📋</span><b>Fiches hebdo</b><small>Points hebdo créés</small></button>` : ""}
      ${associe() ? "" : `<button type="button" class="appli" id="t-bureau"><span class="ic">🏢</span><b>Fiches bureau</b><small>Suivi mensuel</small></button>
      <button type="button" class="appli" id="h-visites"><span class="ic">🔍</span><b>Visites restaurant</b><small>Checklists enregistrées</small></button>`}
    </div>`;
  document.body.classList.add("siege-accueil");
  $("#h-flash").addEventListener("click", () => $("#ouvrir-siege").click());
  if ($("#t-histo-hebdo")) $("#t-histo-hebdo").addEventListener("click", () => ecranHistoHebdo());
  if ($("#t-bureau")) $("#t-bureau").addEventListener("click", () => ouvrirBureau());
  if ($("#h-visites")) $("#h-visites").addEventListener("click", () => ouvrirBureau("visites"));
  scrollTo(0,0);
}

/* ---------- Fiches bureau (compte siège : même code, pas d'accès en plus) ---------- */
function ouvrirBureau(vers){   // vers : "visite" (checklist) ou "visites" (historique des visites) ; sinon l'accueil Bureau
  // on ouvre tout de suite : la liste des personnes se charge sur la page Bureau
  let bs = null; try { bs = JSON.parse(localStorage.getItem("flash-jbg-proto-bureau")); } catch(e) {}
  if (!bs || bs.c !== session.c) bs = {c: session.c, nom: "Siège", fiche: "", siege: true, equipe: []};
  bs.depuisSiege = true;
  const b = !vers && vueQui && vueQui.bureau;   // « Voir comme » : l'espace Bureau s'ouvre comme chez cette personne, en lecture
  bs.comme = b ? {...b, equipe: equipeBureau(b.nom)} : null;
  try { if (vueQui) sessionStorage.setItem("flash-jbg-proto-vue-qui", JSON.stringify(vueQui)); } catch(e) {}
  try { localStorage.setItem("flash-jbg-proto-bureau", JSON.stringify(bs)); } catch(e) {}
  location.href = "bureau/" + (typeof vers === "string" && vers ? "#" + vers : "");
}

