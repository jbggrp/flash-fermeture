/* ---------- Avis Google automatiques (17/12/2026) ----------
   Pour les restaurants de CONFIG.avisGoogleAuto : le script « JBG avis » (CONFIG.urlAvis, ?jour=1) lit les avis Google reçus dans la journée (6h → 6h)
   et la note actuelle. Nombre et note sont alors remplis et verrouillés ; les avis sont listés sous la note et repris dans le WhatsApp.
   Sans réponse (hors ligne, API indisponible) : saisie à la main comme avant. Relu au plus toutes les 5 minutes. */
const avisG = {}, avisDemande = {};
async function chargerAvis(resto, date){
  const k = resto + "|" + date;
  if (!session || !CONFIG.urlAvis || (avisDemande[k] && Date.now() - avisDemande[k] < 300e3)) return;
  avisDemande[k] = Date.now();
  try {
    const r = await fetch(CONFIG.urlAvis + "?jour=1&code=" + encodeURIComponent(session.c) + "&restaurant=" + encodeURIComponent(resto) + "&date=" + date).then(r => r.json());
    if (!r.ok){ delete avisDemande[k]; return; }
    if (!r.auto) return;
    const avant = JSON.stringify(avisG[k] || null);
    avisG[k] = r;
    if (avant !== JSON.stringify(r) && type === "fermeture" && v.restaurant === resto && v.date === date) rendu();
  } catch(e) { delete avisDemande[k]; }
}
const avisJourG = () => avisG[v.restaurant + "|" + v.date] || null;
const avisAuto = () => type === "fermeture" && !!avisJourG();
function appliquerAvis(){
  if (type !== "fermeture") return;
  if (v.restaurant && v.date && (CONFIG.avisGoogleAuto || []).includes(v.restaurant)) chargerAvis(v.restaurant, v.date);
  const a = avisJourG();
  if (a){ v.g_nb = String(a.nb); v.g_note = a.note === null || a.note === undefined ? "" : String(a.note); v.avis_google = a.avis || []; v.avisAuto = true; }
  else if (v.avisAuto){ v.g_nb = ""; v.g_note = ""; delete v.avis_google; v.avisAuto = false; }
}
function etoiles(n){ return "⭐".repeat(Math.max(0, Math.min(5, +n || 0))); }   // « function » : visible depuis msgFermeture
function blocAvis(){
  if (!avisAuto()) return "";
  const l = v.avis_google || [];
  return `<div class="f avis-g"><div class="aide">${l.length ? "" : "Aucun nouvel avis Google depuis 6h."}</div>${l.map(a =>
    `<div class="avis-l"><b>${etoiles(a.etoiles)}</b> <span>${esc(a.heure || "")} · ${esc(a.auteur || "Anonyme")}</span>${a.texte ? `<p>${esc(a.texte)}</p>` : ""}</div>`).join("")}</div>`;
}
const reprisDu16h = id => type === "fermeture" && REPRISE_16H[id] !== undefined && v.repris16 && v.repris16[id] !== undefined && v[id] === v.repris16[id];
