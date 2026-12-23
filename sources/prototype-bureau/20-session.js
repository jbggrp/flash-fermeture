{
const $ = s => document.querySelector(s);
const app = $("#app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, m => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const CLE_SESSION = "flash-jbg-proto-bureau";
let session = null;  // {c, nom, fiche, responsable, siege, equipe:[{nom, fiche}]}
try { session = JSON.parse(localStorage.getItem(CLE_SESSION)); } catch(e) {}
const profil = () => session.comme || session;   // siège, « Voir comme » : la personne regardée {nom, fiche, responsable, equipe}, en lecture seule
let ecran = null, cible = null, mois = moisParDefaut(), fiche = null, statut = "", historique = [], modif = false;
const sig = {apprenti: null, tuteur: null};
const lecture = () => !!session && !!session.siege && !!cible && cible.nom !== session.nom;   // siège : consultation seulement, jamais de modification
const resp = () => !!cible && cible.nom !== session.nom && !lecture();   // je regarde la fiche de quelqu'un de mon équipe

function moisParDefaut(){ const d = new Date(); if (d.getDate() <= 10) d.setMonth(d.getMonth() - 1); return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0"); }
function libelleMois(m){ const [a, n] = m.split("-"); return MOIS[+n - 1] + " " + a; }
const DEBUT_FICHES = "2026-11";   // premier mois des fiches mensuelles dans l'appli
function moisCode(d){ return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0"); }
const DEBUT_RETARD = "2027-01";   // lancement des évaluations : aucun rappel pour les mois d'avant
// Mois passés (depuis janvier 2027) : leurs fiches restent visibles tant qu'elles ne sont pas finalisées
function moisPasses(){ const out = [], d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); while (moisCode(d) >= DEBUT_RETARD){ out.push(moisCode(d)); d.setMonth(d.getMonth() - 1); } return out; }
function listeMois(){ const out = [], d = new Date(); d.setDate(1); for (let i = 0; i < 3; i++){ out.push(moisCode(d)); d.setMonth(d.getMonth() - 1); } return out.filter(m => m >= DEBUT_FICHES); }
function poste(p){ return CONFIG.postes[p] || CONFIG.postes.dirx; }
const sal = p => !!poste(p).salarie;
function titreFiche(p){ return (sal(p) ? "" : "Apprenti(e) ") + poste(p).titre; }
function nomFiche(p){ return sal(p) ? "Suivi mensuel" : "Objectifs mensuels"; }
function evaluateur(p){ return sal(p) ? "Directeur d'exploitation" : "Tuteur / maître d'apprentissage"; }
function appreciations(p){ return sal(p) ? APPRECIATIONS_SALARIE : APPRECIATIONS; }
function objectifs(p){ const c = sal(p) ? CONFIG.communsSalarie : CONFIG.communs; return [...c, ...poste(p).metier].map((o,i) => ({n: i+1, titre: o[0], texte: o[1], commun: i < c.length})); }
function enTete(sur, titre, sub, retour){ $("#sur").textContent = sur; $("#titre").textContent = titre; $("#sub").textContent = sub || ""; $("#retour").hidden = !retour; if (typeof retour === "string") $("#retour").textContent = retour; }
function barre(v){ document.body.classList.toggle("sans-barre", !v); }
function dateFr(s){ if (!s) return ""; const d = new Date(s); return isNaN(d) ? "" : d.toLocaleDateString("fr-FR", {day: "numeric", month: "long"}); }

const LECTURES = ["connexion", "etat", "lire"];   // ne modifient rien : on peut les relancer sans risque
const pause = ms => new Promise(ok => setTimeout(ok, ms));
async function appelUneFois(op, extra, delai){
  const stop = new AbortController(), minuteur = setTimeout(() => stop.abort(), delai);   // jamais bloqué « en cours » sans fin
  try {
    const r = await fetch(CONFIG.urlScript, {method:"POST", signal: stop.signal, headers:{"Content-Type":"text/plain;charset=utf-8"}, body: JSON.stringify({action: "bureau", op, code: session.c, ...extra})});
    return await r.json();
  } catch(e) { throw new Error(e.name === "AbortError" ? "délai dépassé" : "connexion"); }
  finally { clearTimeout(minuteur); }
}
// Google rate parfois une réponse : une lecture est retentée toute seule (3 essais) avant d'afficher une erreur
async function appel(op, extra){
  if (!LECTURES.includes(op)) return appelUneFois(op, extra, 60000);
  for (let essai = 1; ; essai++){
    try { return await appelUneFois(op, extra, essai === 1 ? 30000 : 60000); }
    catch(e) { if (essai === 3 || !navigator.onLine || (essai === 2 && e.message === "délai dépassé")) throw e; await pause(essai * 1000); }
  }
}
function ecranErreur(relancer){
  app.innerHTML = `<section class="card"><div class="statut ko">${navigator.onLine ? "Le serveur des fiches n'a pas répondu. Réessaie dans un instant." : "Pas de connexion internet sur cet appareil."}</div><button type="button" class="btn" id="reessayer" style="margin-top:12px">🔄 Réessayer</button></section>`;
  $("#reessayer").addEventListener("click", relancer);
}
function deconnecter(){ try { localStorage.removeItem(CLE_SESSION); } catch(e) {} location.replace("../"); }

