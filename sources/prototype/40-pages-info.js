/* ---------- Pages d'info : 10 étapes de vente, annuaire, technique ---------- */
let pageOuverte = "";
function ecranPage(k){
  const p = CONFIG.pages[k]; if (!p) return accueil(); pageOuverte = k;
  type = null; ecran = "page"; document.body.className = "choix-recap";
  const resto = restoVu();
  document.documentElement.style.setProperty("--c", couleur(resto));
  enTete(`${p.emoji} ${p.titre}`, resto || "Groupe JBG", "", p.parent ? "← " + CONFIG.pages[p.parent].titre : "← Accueil");
  if (p.versions) return pageEtapes(p);
  if (p.dossiers) return pageAdministratif(p);
  if (p.videos) return pageTutoriel(p);
  if (p.fiches) return pagePostes(p);
  if (p.controles) return pageControle(p);
  if (k === "affichages") return pageAffichages(p);
  if (k === "annuaire") return pageAnnuaire(p);
  if (k === "codes") return pageCodes(p);
  if (k === "recap") return pageRecap(p);
  if (k === "estime") return pageEstime(p);
  app.innerHTML = `<section class="card"><h2>${esc(p.emoji + " " + p.titre)}</h2><div class="statut">🚧 ${esc(p.vide)}</div></section>`;
  scrollTo(0,0);
}

