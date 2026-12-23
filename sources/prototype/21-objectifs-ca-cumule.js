/* ---------- Objectifs du jour (onglet « Objectifs » du Google Sheet, via le script) ---------- */
let objectifs = null;   // {restaurant: {ms, jours:{"2026-12-01": 4021, …}}}
try { objectifs = JSON.parse(localStorage.getItem("flash-jbg-proto-objectifs")); } catch(e) {}
async function chargerObjectifs(){
  if (!session || !CONFIG.urlScript) return;
  try {
    const r = await fetch(CONFIG.urlScript + "?objectifs=" + encodeURIComponent(session.c)).then(r => r.json());
    if (!r.ok){ if (r.erreur === "code") deconnecter(); return; }   // code changé : on redemande le code
    objectifs = r.objectifs;
    try { localStorage.setItem("flash-jbg-proto-objectifs", JSON.stringify(objectifs)); } catch(e) {}
    if (avecObjectif() || type === "hebdo") rendu();
  } catch(e) {}
}
/* ---------- CA cumulé du mois calculé tout seul (onglet « CA cumulé » du Google Sheet, via le script des demandes) ----------
   caJours = {restaurant: {"2026-12-01": 3049.99, …}} : CA TTC de chaque jour déjà connu (Flash fermeture, sinon rattrapage Cashpad).
   Cumul du soir = CA des jours du mois AVANT aujourd'hui + CA midi + CA soir saisis. Sans ces données (hors ligne, script pas à jour) : saisie à la main comme avant. */
let caJours = null;
try { caJours = JSON.parse(localStorage.getItem("flash-jbg-proto-cajours")); } catch(e) {}
async function chargerCumul(){
  if (!session || !CONFIG.urlGroupes) return;
  try {
    const r = await fetch(CONFIG.urlGroupes + "?cumul=1&code=" + encodeURIComponent(session.c)).then(r => r.json());
    if (!r.ok || !r.jours) return;
    caJours = r.jours;
    try { localStorage.setItem("flash-jbg-proto-cajours", JSON.stringify(caJours)); } catch(e) {}
    if (type === "fermeture" || type === "hebdo") rendu();
  } catch(e) {}
}
// Point hebdo de L'Apostrophe : {au, ca, obj} = CA cumulé du mois TTC et 🎯 cumulé, du 1er du mois jusqu'à « au » (fin de la semaine, au plus tard hier)
function cumulHebdo(x){
  if (!x.restaurant || !x.fin) return null;
  const hier = new Date(dateParDefaut() + "T12:00"); hier.setDate(hier.getDate() - 1);
  const h = `${hier.getFullYear()}-${String(hier.getMonth()+1).padStart(2,"0")}-${String(hier.getDate()).padStart(2,"0")}`;
  const au = x.fin < h ? x.fin : h, mois = au.slice(0, 7);
  const somme = j => { const ds = j ? Object.keys(j).filter(d => d.slice(0, 7) === mois && d <= au) : []; return ds.length ? Math.round(ds.reduce((s, d) => s + (+j[d] || 0), 0)) : null; };
  const o = objectifs && objectifs[x.restaurant];
  return {au, ca: somme(caJours && caJours[x.restaurant]), obj: somme(o && o.jours)};
}
function cumulVeille(){
  const j = caJours && caJours[v.restaurant];
  if (!j || !v.date) return null;
  const mois = String(v.date).slice(0, 7);
  return Object.keys(j).filter(d => d.slice(0, 7) === mois && d < v.date).reduce((s, d) => s + (+j[d] || 0), 0);
}
const cumulAuto = () => type === "fermeture" && !apo(v) && cumulVeille() !== null;
function appliquerCumul(){
  if (cumulAuto()){ const n = k => +v[k] || 0; v.ca_cumul = String(Math.round((cumulVeille() + n("ca_midi") + n("ca_soir")) * 100) / 100); v.cumulAuto = true; }
  else if (v.cumulAuto){ v.ca_cumul = ""; v.cumulAuto = false; }
}
