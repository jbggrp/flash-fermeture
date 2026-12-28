const chargerEstimeHebdo = () => chargerEstime(estimeResto()).then(() => { if (type === "hebdo") maj(); }).catch(() => {});
rendu(); chargerObjectifs(); chargerCumul(); chargerEstimeHebdo(); photosReprendre();
if (session && new URLSearchParams(location.search).get("ouvrir") === "recap"){ history.replaceState(null, "", location.pathname); ecranPage("recap"); }   // clic sur une notification de fiche
if (session && !verrouille() && location.hash === "#historique"){ history.replaceState(null, "", location.pathname); ecranDossierHisto(); }   // retour depuis Visites restaurant
if (session) rafraichirJetonNotif();
{ const vu = new URLSearchParams(location.search).get("vue");   // arrivée par l'interrupteur Prototype / Équipes
  if (vu !== null){ history.replaceState(null, "", location.pathname); if (session && !verrouille() && !directeur() && ((vu === "bureau" && !associe()) || mesRestos().some(r => r.nom === vu))){ vueComme = vu; accueil(); } } }
}

function iso(d){ const p = n => String(n).padStart(2,"0"); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; }
function eur(n, dec){ return (+n||0).toLocaleString("fr-FR",{minimumFractionDigits:dec||0, maximumFractionDigits:dec||0}).replace(/ | /g," ") + " €"; }
function num(n){ return String(+n||0).replace(".", ","); }
function pct(n){ return num(n) + " %"; }
function signe(n){ const r = Math.round(n); return (r > 0 ? "+" : r < 0 ? "−" : "") + Math.abs(r).toLocaleString("fr-FR").replace(/ | /g," "); }
function btn(x){ if (!x) return "—"; if (x.r === "❌") return `❌ (${x.d})`; if (x.r === "À signaler" || x.r === "Problème") return x.d; return x.r; }
function heure(h){ return String(h||"").replace(":", "h"); }
function dateCourte(s){ if (!s) return ""; const d = new Date(s + "T12:00"); return isNaN(d) ? s : d.toLocaleDateString("fr-FR", {weekday:"short", day:"numeric", month:"long"}); }
function dateLongue(s){ const d = new Date(s+"T12:00"); return isNaN(d) ? s : d.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"}); }
