/* ---------- Écran 2 : accueil, 2 grandes tuiles ---------- */
function tuilesAccueil(resto, apercu){   // apercu : le siège regarde l'accueil d'un restaurant (sélecteur « Voir comme »)
  if (resto && limite(resto)) return {tuiles: (CONFIG.applisLimitees || {})[resto] || [], pages: ((CONFIG.pagesLimitees || {})[resto] || []).filter(k => pageOuverteA(k, resto)), siege: false};   // restaurant limité : le Flash (+ ses tuiles autorisées)
  const tel = verrouille() || apercu;
  return {tuiles: CONFIG.accueil.applis.filter(t => tel ? demandeOuverte(t, resto) : !associe() || mesRestos().some(r => demandeOuverte(t, r.nom) && (!limite(r.nom) || ((CONFIG.applisLimitees || {})[r.nom] || []).includes(t)))),
    pages: CONFIG.accueil.pages.filter(k => pageOuverteA(k, resto)), siege: !tel && !!CONFIG.urlGroupes};
}
function pageOuverteA(k, resto){ const p = CONFIG.pages[k];
  if (p && p.perso && (!CONFIG.urlEstime || !(associe() || siegeReel()) || (siegeReel() && vueComme) || (!resto && !mesRestos().some(r => p.restaurants.includes(r.nom))))) return false;   // accès personnels et siège (Léo 23/12 : « siège doit tout pouvoir faire ») ; absente de la vue d'un restaurant, comme pour l'équipe
  return !!p && (!p.restaurants || !resto || p.restaurants.includes(resto)); }   // page réservée à certains restaurants (ex. Classement)
function accueilVide(){ const t = tuilesAccueil(restoVu(), !verrouille() && !!restoVu()); return !t.tuiles.length && !t.pages.length && !t.siege; }
function accueil(){
  if (!session) return ecranConnexion();
  type = null; ecran = "accueil"; document.body.className = "accueil";
  const estSiege = !verrouille(), vue = estSiege ? vueComme : "";
  if (vueQui && vueQui.cat === "bureau") return accueilBureauApercu();
  const resto = verrouille() ? session.resto : vue;
  document.documentElement.style.setProperty("--c", couleur(resto));
  enTete("Flash JBG", resto || (associe() ? nomAssocie() : "Groupe JBG"), dateLongue(dateParDefaut()), false, true);
  if (estSiege) selecteurVue();
  const {tuiles, pages, siege} = tuilesAccueil(resto, !!vue);
  if (!vue && accueilVide()) return ecranRecaps(true);   // seulement « Flash » : on ouvre directement le choix du récap
  const large = pages.includes("recap") ? CONFIG.pages.recap : null;   // Léo 18/12 : partie Objectif tout en haut, en longueur
  app.innerHTML = `${vueQui ? carteQui() : bandeauVue()}<div class="apps">
      ${large ? `<button type="button" class="appli large" data-page="recap"><span class="ic">${large.emoji}</span><span><b>${esc(large.titre)}</b>${large.resume ? `<small>${esc(large.resume)}</small>` : ""}</span></button>` : ""}
      <button type="button" class="appli" id="t-recap"><span class="ic">⚡</span><b>Flash</b></button>
      ${tuiles.map(t => `<button type="button" class="appli" id="t-${t}"><span class="ic">${CONFIG[t].emoji}</span><b>${esc(CONFIG[t].titre)}</b></button>`).join("")}
      ${pages.filter(k => k !== "recap").map(k => [k, CONFIG.pages[k]]).map(([k, p]) => `<button type="button" class="appli" data-page="${k}"><span class="ic">${p.emoji}</span><b>${esc(p.titre)}</b>${k === "estime" ? `<small>${esc(p.resume)}</small>` : ""}</button>`).join("")}
      ${!siege || associe() ? "" : `<button type="button" class="appli" id="t-visite"><span class="ic">🔍</span><b>Visite restaurant</b><small>Checklist état du restaurant</small></button>`}
      ${!siege ? "" : `<button type="button" class="appli" id="t-historique"><span class="ic">🗂️</span><b>Historique</b><small>Flash, fiches, visites</small></button>`}
    </div>
    ${blocNotif()}
    <div class="stack"><button type="button" class="lien-siege" id="changer-code">${verrouille() ? "Changer de code" : "Se déconnecter"}</button></div>`;
  $("#t-recap").addEventListener("click", ecranRecaps);
  brancherNotif();
  brancherApercu();
  tuiles.forEach(t => $("#t-" + t).addEventListener("click", () => ouvrir(t)));
  app.querySelectorAll("[data-page]").forEach(b => b.addEventListener("click", () => ecranPage(b.dataset.page)));
  $("#changer-code").addEventListener("click", deconnecter);
  if ($("#t-historique")) $("#t-historique").addEventListener("click", ecranDossierHisto);
  if ($("#t-visite")) $("#t-visite").addEventListener("click", () => ouvrirBureau("visite"));
  document.body.classList.toggle("siege-accueil", siege);   // le lien « Accès siège » est rangé dans Historique
  scrollTo(0,0);
  prechargerListes();
}

