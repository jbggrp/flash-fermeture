/* ---------- Accès siège : historique ---------- */
let codeSiege = "", historique = [];
try { codeSiege = localStorage.getItem("flash-jbg-proto-code") || ""; } catch(e) {}
// Filtres à cocher : plusieurs récaps et plusieurs restaurants à la fois
const puce = (nom, val, coche, extra) => `<label class="puce"><input type="checkbox" name="${nom}" value="${esc(val)}" ${coche ? "checked" : ""}>${extra || ""}${esc(val)}</label>`;
$("#h-type").innerHTML = Object.values(CONFIG.envois).map(e => puce("h-type", e.titre, e.titre === "Flash fermeture", e.emoji + " ")).join("")
  + `<button type="button" class="puce tout" data-cible="h-type">Tous</button>`;
function pucesRestos(){   // associé : seulement ses restaurants
  $("#h-resto").parentNode.hidden = !!directeur();   // un seul restaurant : rien à choisir
  const n = mesRestos().map(r => r.nom).join("|"); if ($("#h-resto").dataset.n === n) return;
  $("#h-resto").dataset.n = n;
  $("#h-resto").innerHTML = mesRestos().map(r => puce("h-resto", r.nom, true, `<span class="pastille" style="background:${r.couleur}"></span>`)).join("")
    + `<button type="button" class="puce tout" data-cible="h-resto">Tout cocher / décocher</button>`;
}
pucesRestos();
document.addEventListener("click", e => { const b = e.target.closest(".puce.tout"); if (!b) return;   // aussi pour les puces refaites (associé)
  const cases = [...document.querySelectorAll(`input[name="${b.dataset.cible}"]`)], tout = cases.every(c => c.checked);
  cases.forEach(c => c.checked = !tout); afficherHistorique();
});
const coches = nom => [...document.querySelectorAll(`input[name="${nom}"]:checked`)].map(c => c.value);
$("#ouvrir-siege").addEventListener("click", () => {
  if (!CONFIG.urlScript){ alerteCode("L'historique n'est pas encore branché (urlScript vide dans la configuration)."); $("#modal-code").classList.add("open"); return; }
  // accès siège : le code de connexion suffit (pas besoin de le retaper)
  // toujours celui de la session : un ancien code gardé sur l'appareil bloquait les directeurs (30/12)
  if (session && !verrouille()) codeSiege = session.c;
  if (codeSiege) chargerHistorique(true); else { $("#code-err").hidden = true; $("#modal-code").classList.add("open"); $("#code").focus(); }
});
$("#annuler-code").addEventListener("click", () => $("#modal-code").classList.remove("open"));
$("#form-code").addEventListener("submit", e => { e.preventDefault(); codeSiege = $("#code").value.trim(); chargerHistorique(true); });
$("#quitter-siege").addEventListener("click", () => { document.body.classList.remove("mode-siege"); if (session && !verrouille() && !type) return ecranDossierHisto(); if (type) majDate(); jourAffiche = dateParDefaut(); rendu(); scrollTo(0,0); });
$("#h-maj").addEventListener("click", () => chargerHistorique(false));
["#h-type","#h-resto","#h-du","#h-au"].forEach(s => $(s).addEventListener("change", afficherHistorique));
["#h-du","#h-au"].forEach(s => $(s).addEventListener("input", afficherHistorique));
function alerteCode(t){ const e = $("#code-err"); e.hidden = false; e.textContent = t; }

// Un seul envoi par restaurant + jour + type de récap : on garde le dernier (renvois, tests). Le Sheet n'est pas modifié.
function garderDerniers(flashs){
  const derniers = new Map();
  (flashs || []).forEach((f, i) => {
    const e = {...f, type: f.type || "Flash fermeture", _i: i}, k = [e.restaurant, e.date, e.type].join("|"), d = derniers.get(k);
    if (!d || String(e.horodatage ?? "") >= String(d.horodatage ?? "")) derniers.set(k, e);
  });
  return [...derniers.values()];
}
// Lecture du Sheet (un seul appel à la fois) ; la réponse est gardée sur l'appareil pour la prochaine ouverture
const cleHisto = c => "histo|" + c;
let histoEnCours = null, histoEnCoursCode = "";
function lireHistoriqueScript(c){
  if (histoEnCours && histoEnCoursCode === c) return histoEnCours;
  histoEnCoursCode = c;
  histoEnCours = fetch(CONFIG.urlScript + "?code=" + encodeURIComponent(c)).then(r => r.json())
    .then(r => { if (r.ok) cacheEcrire(cleHisto(c), {t: Date.now(), flashs: r.flashs || []}); return r; })
    .finally(() => { histoEnCours = null; });
  return histoEnCours;
}
// Accueil siège : l'historique est préparé en fond (au plus 1 fois par minute, comme les autres listes)
function prechargerHistorique(){
  const c = session && !verrouille() ? session.c : codeSiege;
  if (CONFIG.urlScript && c) lireHistoriqueScript(c).catch(() => {});
}
function ouvrirEcranSiege(ouvrirSiege){
  $("#modal-code").classList.remove("open"); $("#code").value = ""; pucesRestos();
  document.body.className = "mode-siege"; if (ouvrirSiege) scrollTo(0,0);
  document.documentElement.style.setProperty("--c", "#212221");
  enTete(associe() ? "Historique" : "Accès siège", associe() ? "Flash" : "Historique", directeur() || (associe() ? nomAssocie() : "Groupe JBG"), "← Historique");   // Léo 18/12 : bouton retour vers le dossier Historique
}
async function chargerHistorique(ouvrirSiege){
  if (!$("#h-du").value){ const d = new Date(); d.setDate(d.getDate()-6); $("#h-du").value = iso(d); $("#h-au").value = iso(new Date()); }
  const c = codeSiege, copie = await cacheLire(cleHisto(c));
  let affiche = false;
  if (copie && copie.flashs){   // ouverture immédiate avec la dernière copie, mise à jour juste après
    historique = garderDerniers(copie.flashs); ouvrirEcranSiege(ouvrirSiege); afficherHistorique(); affiche = true;
  } else if (ouvrirSiege && session && !verrouille() && c === session.c){   // code déjà vérifié à la connexion : on ouvre l'écran tout de suite
    ouvrirEcranSiege(true); $("#h-liste").innerHTML = `<div class="vide">Chargement…</div>`; affiche = true;
  } else $("#h-liste").innerHTML = `<div class="vide">Chargement…</div>`;
  const bt = $("#h-maj"); bt.disabled = true; bt.textContent = "⏳ Mise à jour…";
  lireHistoriqueScript(c).then(r => {
    if (!r.ok){ try { localStorage.removeItem("flash-jbg-proto-code"); } catch(e) {} codeSiege = "";
      document.body.classList.remove("mode-siege"); $("#modal-code").classList.add("open"); alerteCode("Code incorrect."); return; }
    try { localStorage.setItem("flash-jbg-proto-code", c); } catch(e) {}
    historique = garderDerniers(r.flashs);
    if (!affiche) ouvrirEcranSiege(ouvrirSiege);
    if (document.body.classList.contains("mode-siege")) afficherHistorique();
  }).catch(() => {
    if (affiche && copie) return;   // on garde la copie affichée
    document.body.classList.remove("mode-siege"); $("#modal-code").classList.add("open"); alerteCode("Impossible de joindre l'historique. Vérifie la connexion.");
  }).finally(() => { bt.disabled = false; bt.textContent = "Actualiser"; });
}

// Chiffres d'un flash fermeture : colonnes du Google Sheet si présentes, sinon relus dans le message
function nombreDe(txt){ if (txt === undefined || txt === null) return null; const n = parseFloat(String(txt).replace(/[\s  €%]/g, "").replace("−","-").replace(",", ".")); return isNaN(n) ? null : n; }
function chiffres(f){
  const m = String(f.message || ""), lu = re => { const x = m.match(re); return x ? nombreDe(x[1]) : null; };
  const champ = (k, re) => String(f[k] ?? "").trim() !== "" && !isNaN(+f[k]) ? +f[k] : lu(re);
  return {ca: +f.ca_total || lu(/CA total TTC : ([\d\s  .,]+)/) || 0,
    obj: champ("objectif", /(?:Objectif CA TTC|🎯 CA TTC) : ([\d\s  .,]+)/),
    ms: champ("ms", /(?:Masse Salariale|➗ ?MS) : ([\d.,]+)/i),
    objMs: champ("obj_ms", /(?:Objectif MS|🎯 MS) : ([\d.,]+)/)};
}
function ecartPt(d){ const r = Math.round(d*10)/10; return (r > 0 ? "+" : r < 0 ? "−" : "") + num(Math.abs(r)); }
function blocChiffres(c){
  const ec = c.obj === null ? "—" : `<span class="${c.ca - c.obj >= 0 ? "pos" : "neg"}">${signe(c.ca - c.obj)} €</span>`;
  const em = c.ms === null || c.objMs === null ? "—" : `<span class="${c.ms <= c.objMs ? "pos" : "neg"}">${ecartPt(c.ms - c.objMs)} pt</span>`;
  return `<div class="chiffres"><span></span><span class="e">Réel</span><span class="e">🎯</span><span class="e">Écart</span>
    <span class="k">CA TTC</span><span>${eur(c.ca)}</span><span>${c.obj === null ? "—" : eur(c.obj)}</span><span>${ec}</span>
    <span class="k">MS</span><span>${c.ms === null ? "—" : pct(c.ms)}</span><span>${c.objMs === null ? "—" : pct(c.objMs)}</span><span>${em}</span></div>`;
}
function afficherHistorique(){
  const ordreTypes = Object.values(CONFIG.envois).map(e => e.titre), ordreRestos = mesRestos().map(r => r.nom);
  const types = coches("h-type"), restos = coches("h-resto"), du = $("#h-du").value, au = $("#h-au").value;
  const dansPeriode = f => (!du || f.date >= du) && (!au || f.date <= au);
  const liste = historique.filter(f => types.includes(f.type) && restos.includes(f.restaurant) && dansPeriode(f));
  // Chiffres : calculés sur un seul type pour ne pas compter deux fois le CA (le plus complet des récaps cochés)
  const ref = [...types].sort((x,y) => ordreTypes.indexOf(y) - ordreTypes.indexOf(x))[0];
  const base = liste.filter(f => f.type === ref);
  const ca = base.reduce((s,f) => s + (+f.ca_total||0), 0);
  const cms = base.map(f => +f.couvert_moyen).filter(x => x > 0);
  const avecObj = base.filter(f => String(f.ecart_objectif ?? "") !== ""), atteint = avecObj.filter(f => +f.ecart_objectif >= 0).length;
  $("#h-kpis").innerHTML = `<div><b>${liste.length}</b><span>Envois reçus</span></div><div><b>${eur(ca)}</b><span>CA cumulé TTC</span></div>`
    + `<div><b>${cms.length ? eur(cms.reduce((x,y) => x+y, 0)/cms.length, 2) : "—"}</b><span>CM TTC (moyenne)</span></div><div><b>${avecObj.length ? Math.round(atteint/avecObj.length*100) + " %" : "—"}</b><span>Jours 🎯 atteint</span></div>`;
  $("#h-kpis-note").textContent = types.length > 1 ? `CA, CM et 🎯 calculés sur les ${ref}.` : "";
  // Envois manquants : pour chaque jour, chaque récap coché, les restaurants cochés qui n'ont rien envoyé
  const jours = []; if (du && au) for (let d = new Date(du+"T12:00"); iso(d) <= au && jours.length < 62; d.setDate(d.getDate()+1)) jours.push(iso(d));
  const recu = (j, t, r) => historique.some(f => f.date === j && f.type === t && f.restaurant === r);
  const manques = [];
  jours.forEach(j => types.forEach(t => { const rs = restos.filter(r => !recu(j, t, r)); if (rs.length) manques.push([j, t, rs]); }));
  $("#h-manque").innerHTML = !types.length || !restos.length ? "Coche au moins un récap et un restaurant."
    : manques.length ? manques.reverse().map(([j, t, rs]) => `<p><b>${esc(dateLongue(j))}</b>${types.length > 1 ? " · " + esc(t) : ""} : ${rs.length === ordreRestos.length ? "tous les restaurants" : rs.map(esc).join(", ")}</p>`).join("")
    : "Aucun manque sur la période 👍";
  // Tableau tous restaurants : CA / objectif / écart et MS / objectif / écart (flash fermeture)
  const fer = historique.filter(f => f.type === "Flash fermeture" && restos.includes(f.restaurant) && dansPeriode(f));
  const lignes = ordreRestos.filter(r => restos.includes(r)).map(r => {
    const fs = fer.filter(f => f.restaurant === r), ch = fs.map(chiffres);
    const somme = k => ch.reduce((s,c) => s + (c[k] ?? 0), 0), moy = k => { const x = ch.map(c => c[k]).filter(y => y !== null); return x.length ? x.reduce((a,b) => a+b, 0)/x.length : null; };
    const avecObj = ch.filter(c => c.obj !== null);
    return {r, n: fs.length, ca: somme("ca"), obj: avecObj.length ? avecObj.reduce((s,c) => s + c.obj, 0) : null, caAvecObj: avecObj.reduce((s,c) => s + c.ca, 0), ms: moy("ms"), objMs: moy("objMs")};
  });
  const td = (x, f) => x === null || x === undefined ? "—" : f(x);
  const ecartCa = (ca, obj) => obj === null ? "—" : `<span class="${ca - obj >= 0 ? "pos" : "neg"}">${signe(ca - obj)} €</span>`;
  const ecartMs = (ms, obj) => ms === null || obj === null ? "—" : `<span class="${ms <= obj ? "pos" : "neg"}">${ecartPt(ms - obj)} pt</span>`;
  const pc = x => num(Math.round(x*10)/10) + " %";
  const tot = lignes.reduce((t,l) => ({n: t.n + l.n, ca: t.ca + l.ca, obj: l.obj === null ? t.obj : (t.obj ?? 0) + l.obj, caAvecObj: t.caAvecObj + l.caAvecObj}), {n:0, ca:0, obj:null, caAvecObj:0});
  const msL = lignes.filter(l => l.ms !== null), objL = lignes.filter(l => l.objMs !== null);
  const moyL = (a, k) => a.length ? a.reduce((s,l) => s + l[k], 0)/a.length : null;
  $("#h-tab").innerHTML = !lignes.length ? `<div class="vide">Coche au moins un restaurant.</div>` : `<table class="tab"><thead><tr><th>Restaurant</th><th>Jours</th><th class="sep">CA TTC</th><th>🎯 CA</th><th>Écart CA</th><th class="sep">MS</th><th>🎯 MS</th><th>Écart MS</th></tr></thead><tbody>`
    + lignes.map(l => `<tr><td><span class="pastille" style="background:${couleur(l.r)}"></span>${esc(l.r)}</td><td>${l.n}</td><td class="sep">${l.n ? eur(l.ca) : "—"}</td><td>${td(l.obj, eur)}</td><td>${ecartCa(l.caAvecObj, l.obj)}</td><td class="sep">${td(l.ms, pc)}</td><td>${td(l.objMs, pc)}</td><td>${ecartMs(l.ms, l.objMs)}</td></tr>`).join("")
    + `<tr class="total"><td>${associe() ? "Total" : "Total groupe"}</td><td>${tot.n}</td><td class="sep">${eur(tot.ca)}</td><td>${td(tot.obj, eur)}</td><td>${ecartCa(tot.caAvecObj, tot.obj)}</td><td class="sep">${td(moyL(msL,"ms"), pc)}</td><td>${td(moyL(objL,"objMs"), pc)}</td><td>${ecartMs(moyL(msL,"ms"), moyL(objL,"objMs"))}</td></tr></tbody></table>`;
  $("#h-tab-note").textContent = "D'après les flashs fermeture de la période. Sur plusieurs jours : CA et 🎯 additionnés, MS en moyenne. Écart MS en points (vert = MS sous le 🎯).";

  // Récaps en grille, regroupés par jour (le plus récent en haut)
  const parJour = {};
  liste.forEach(f => (parJour[f.date] = parJour[f.date] || []).push(f));
  const joursAffiches = Object.keys(parJour).sort().reverse();
  if (!types.length || !restos.length){ $("#h-liste").innerHTML = `<section class="card"><div class="vide">Coche au moins un récap et un restaurant.</div></section>`; return; }
  if (!joursAffiches.length){ $("#h-liste").innerHTML = `<section class="card"><div class="vide">Aucun envoi sur cette période.</div></section>`; return; }
  const gras = t => esc(t).replace(/\*([^*\n]+)\*/g, "<b>$1</b>");
  $("#h-liste").innerHTML = joursAffiches.map(j => {
    const fs = parJour[j].sort((a,b) => ordreRestos.indexOf(a.restaurant) - ordreRestos.indexOf(b.restaurant) || ordreTypes.indexOf(a.type) - ordreTypes.indexOf(b.type) || String(a.horodatage).localeCompare(String(b.horodatage)));
    return `<h3 class="jour">${esc(dateLongue(j))}<small>${fs.length} récap${fs.length > 1 ? "s" : ""}</small></h3><div class="recaps">` + fs.map(f => {
      const r = CONFIG.restaurants.find(x => x.nom === f.restaurant), e = Object.values(CONFIG.envois).find(x => x.titre === f.type);
      const obj = String(f.ecart_objectif ?? "") === "" ? "" : +f.ecart_objectif >= 0 ? " ✅" : " ❌";
      return `<article class="recap" style="--rc:${r ? r.couleur : "#212221"}"><div class="recap-hd">
        <b>${esc(f.restaurant)}</b><span class="m">${+f.ca_total ? esc(eur(f.ca_total)) + " TTC" : ""}${obj}</span>
        <small>${e ? e.emoji + " " : ""}${esc(f.type)} · ${esc(f.manager)}</small><small style="text-align:right">${+f.couverts ? esc(f.couverts) + " couverts" : ""}</small>
      </div>${f.type === "Flash fermeture" ? blocChiffres(chiffres(f)) : ""}<pre>${gras(f.message)}</pre></article>`;
    }).join("") + `</div>`;
  }).join("");
}

