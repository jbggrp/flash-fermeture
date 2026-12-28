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
  if (p.fiches) return pagePostes(p);
  if (p.controles) return pageControle(p);
  if (k === "affichages") return pageAffichages(p);
  if (k === "recettes") return pageRecettes(p);
  if (k === "annuaire") return pageAnnuaire(p);
  if (k === "recap") return pageRecap(p);
  if (k === "estime") return pageEstime(p);
  if (k === "classement") return pageClassement(p);
  app.innerHTML = `<section class="card"><h2>${esc(p.emoji + " " + p.titre)}</h2><div class="statut">🚧 ${esc(p.vide)}</div></section>`;
  scrollTo(0,0);
}

/* Classement (16/12/2026) : totaux du mois par restaurant, calculés par le script des demandes (?classement=1&mois=AAAA-MM)
   à partir du dernier Flash fermeture de chaque jour. Tout le monde voit tous les restaurants (challenge entre équipes). */
let moisClassement = "", donneesClassement = {}, ligneOuverte = "";
function moisDecale(m, n){ const [a, b] = m.split("-").map(Number), d = new Date(a, b - 1 + n, 1); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); }
async function pageClassement(p){
  if (!session) return ecranConnexion();
  const actuel = dateParDefaut().slice(0, 7);
  if (!moisClassement || moisClassement > actuel) moisClassement = actuel;
  const m = moisClassement, nom = "classement-" + m;
  const ici = () => pageOuverte === "classement" && ecran === "page" && moisClassement === m;
  if (!donneesClassement[m]) donneesClassement[m] = lireListe(nom);
  afficherClassement(p);
  try {
    if (!CONFIG.urlGroupes) throw new Error("script");
    const [r, av] = await Promise.all([appelListe(nom, `${CONFIG.urlGroupes}?classement=1&mois=${m}&code=${encodeURIComponent(session.c)}`),
      CONFIG.urlAvis ? appelListe("avis-" + m, `${CONFIG.urlAvis}?mois=${m}&code=${encodeURIComponent(session.c)}`).catch(() => null) : null]);
    const neuf = {maj: r.maj || "", restos: r.restos || {}};
    // Avis Google lus chez Google (17/12) : remplacent la somme saisie dans les Flash fermeture, pour les restaurants reliés
    if (av && av.restos) Object.keys(av.restos).filter(x => (CONFIG.avisGoogleAuto || []).includes(x)).forEach(x => {
      const o = neuf.restos[x] = neuf.restos[x] || {jours: 0, v: {}, avisIgnores: 0};
      o.v = {...o.v, g_nb: +av.restos[x].nb || 0}; o.avisIgnores = 0; o.avisAuto = true;
    });
    const change = JSON.stringify(neuf) !== JSON.stringify(donneesClassement[m]);
    donneesClassement[m] = neuf; garderListe(nom, neuf);
    if (ici() && change) afficherClassement(p);
  } catch(e) {
    if (!ici() || donneesClassement[m]) return;
    $("#classement-liste").innerHTML = `<div class="statut ko">⚠️ Classement indisponible (${e.message === "code" ? "code refusé" : "connexion ?"}).</div>
      <button type="button" class="btn sec" id="re-classement">Réessayer</button>`;
    $("#re-classement").addEventListener("click", () => pageClassement(p));
  }
}
function lignesClassement(p, d){
  // pour chaque ligne : les restaurants qui l'ont dans leur Flash fermeture, triés du plus grand au plus petit
  const restos = Object.keys(d.restos || {}).filter(r => CONFIG.restaurants.some(x => x.nom === r) && (!p.restaurants || p.restaurants.includes(r)));
  const aLaLigne = (r, l) => l.id === "avis" || l.id === "couverts" ? true : l.id === "gocity" ? r !== "L'Apostrophe"
    : ventesDe(r).some(x => l.cles.includes(x.id === "pdj" ? "pdj_nb" : x.id));
  return p.lignes.map(l => {
    const rangs = restos.filter(r => aLaLigne(r, l)).map(r => ({r, n: l.cles.reduce((s, k) => s + (+(d.restos[r].v || {})[k] || 0), 0)}))
      .sort((a, b) => b.n - a.n || a.r.localeCompare(b.r, "fr"));
    rangs.forEach((x, i) => x.rang = i && x.n === rangs[i - 1].n ? rangs[i - 1].rang : i + 1);   // ex aequo = même rang
    return {...l, rangs};
  }).filter(l => l.rangs.length >= 2);
}
function afficherClassement(p){
  const m = moisClassement, d = donneesClassement[m], actuel = dateParDefaut().slice(0, 7);
  const moi = restoVu();
  const [a, b] = m.split("-").map(Number), titreMois = MOIS_FR[b - 1] + " " + a;
  const fmt = n => (Math.round(n * 10) / 10).toLocaleString("fr-FR").replace(/\s/g, "\u00a0");
  let corps;
  if (!d) corps = `<div class="statut">⏳ Chargement du classement…</div>`;
  else {
    const lignes = lignesClassement(p, d);
    if (!lignes.length) corps = `<div class="statut">Aucun Flash fermeture enregistré en ${esc(titreMois)}.</div>`;
    else corps = lignes.map(l => {
      const top = l.rangs.filter(x => x.rang === 1), ouvert = ligneOuverte === l.id, max = l.rangs[0].n || 1;
      const mien = moi && l.rangs.find(x => x.r === moi);
      return `<div class="cl-ligne${ouvert ? " ouvert" : ""}">
        <button type="button" class="cl-tete" data-ligne="${l.id}" aria-expanded="${ouvert}">
          <span class="cl-lab">${l.emoji} ${esc(l.label)}</span>
          <span class="cl-roi">👑 ${top.map(x => `<span class="pastille" style="background:${couleur(x.r)}"></span>${esc(x.r)}`).join(" · ")}<b>${fmt(top[0].n)}</b></span>
          ${mien && mien.rang > 1 ? `<span class="cl-moi">Vous : ${mien.rang}<sup>e</sup> sur ${l.rangs.length} · ${fmt(mien.n)}</span>` : ""}
        </button>
        ${!ouvert ? "" : `<ol class="cl-rangs">${l.rangs.map(x => `<li class="${x.r === moi ? "moi" : ""}">
          <span class="cl-n">${x.rang === 1 ? "👑" : x.rang}</span><span class="cl-nom">${esc(x.r)}</span><b>${fmt(x.n)}</b>
          <span class="cl-barre"><span style="width:${Math.max(2, Math.round(x.n / max * 100))}%;background:${couleur(x.r)}"></span></span></li>`).join("")}</ol>`}
      </div>`;
    }).join("");
  }
  const majTxt = d && d.maj ? `Flash fermeture pris en compte jusqu'au ${+d.maj.slice(8)} ${MOIS_FR[+d.maj.slice(5, 7) - 1]} inclus.` : "";
  app.innerHTML = `<section class="card"><h2>${esc(p.emoji + " " + p.titre)}</h2>
    <div class="cl-mois"><button type="button" id="cl-avant" aria-label="Mois précédent">‹</button><b>${esc(titreMois[0].toUpperCase() + titreMois.slice(1))}</b>
      <button type="button" id="cl-apres" aria-label="Mois suivant" ${m >= actuel ? "disabled" : ""}>›</button></div>
    <p class="cl-note">Totaux depuis le 1<sup>er</sup> du mois, d'après le Flash fermeture de chaque soir. ${majTxt}${d && Object.keys(d.restos || {}).some(r => d.restos[r].avisAuto) ? ` Avis Google de ${Object.keys(d.restos).filter(r => d.restos[r].avisAuto).join(", ")} : lus directement chez Google.` : ""} Touchez une ligne pour voir tout le classement.</p>
    <div id="classement-liste">${corps}</div></section>`;
  $("#cl-avant").addEventListener("click", () => { moisClassement = moisDecale(m, -1); ligneOuverte = ""; pageClassement(p); });
  $("#cl-apres").addEventListener("click", () => { if (m < actuel){ moisClassement = moisDecale(m, 1); ligneOuverte = ""; pageClassement(p); } });
  app.querySelectorAll("[data-ligne]").forEach(btn => btn.addEventListener("click", () => {
    ligneOuverte = ligneOuverte === btn.dataset.ligne ? "" : btn.dataset.ligne; const y = scrollY; afficherClassement(p); scrollTo(0, y);
  }));
}

