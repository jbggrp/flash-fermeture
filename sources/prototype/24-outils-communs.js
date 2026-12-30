function objectifDuJour(){
  const o = objectifs && objectifs[v.restaurant], ca = o && o.jours[v.date];
  if (!ca) return null;
  const mois = String(v.date).slice(0, 7), cumul = Object.keys(o.jours).filter(d => d.slice(0, 7) === mois && d <= v.date).reduce((s, d) => s + (+o.jours[d] || 0), 0);
  return {ca, ms:o.ms, cumul};
}
// 🎯 MS laissé vide et grisé : nouveau restaurant sans objectif de MS du siège
function sansObjMs(x){
  const o = objectifs && objectifs[x.restaurant];
  return CONFIG.sansObjectifMs.includes(x.restaurant) && !(o && o.jours[x.date] && +o.ms);
}
const avecObjectif = () => type === "fermeture" || type === "start";
function appliquerObjectif(){
  if (!avecObjectif()) return;
  const o = objectifDuJour();
  if (o){ v.objectif = String(o.ca); v.obj_ms = String(o.ms); if (type === "fermeture") v.obj_cumul = String(o.cumul); v.objAuto = true; }
  else if (v.objAuto){ v.objectif = ""; v.obj_ms = ""; v.obj_cumul = ""; v.objAuto = false; }   // pas d'objectif prévu ce jour-là : à saisir
  if (sansObjMs(v)) v.obj_ms = "";
}
const fixe = id => (avecObjectif() && id === "obj_ms" && sansObjMs(v)) || (avecObjectif() && (id === "objectif" || id === "obj_ms" || id === "obj_cumul") && !!objectifDuJour()) || (id === "ca_cumul" && cumulAuto() && !apo(v)) || ((id === "g_nb" || id === "g_note") && avisAuto());
const DEMANDES = ["groupe", "achat"];   // formulaires qui s'enregistrent dans un fichier (pas de WhatsApp)
const estDemande = (t = type) => DEMANDES.includes(t);
const APPLIS = ["hebdo", ...DEMANDES];   /* Léo 18/12 : feuille de caisse supprimée (code dans l'historique git) */   // tuiles-formulaires de l'accueil, dans l'ordre (en plus de Flash) ; Point hebdo juste après Flash
const estAppli = (t = type) => APPLIS.includes(t);
const envoi = () => CONFIG.envois[type] || (estAppli() ? CONFIG[type] : null);
let ecran = "accueil";   // sans formulaire ouvert : "accueil" (2 tuiles) ou "recaps" (choix du récap)
const demandeOuverte = (t, r) => CONFIG[t].restaurants.includes(r);
const limite = r => (CONFIG.envoisLimites || {})[r];   // envois autorisés pour ce restaurant, ou rien = tous
const envoisVisibles = () => { const l = restoVu() ? limite(restoVu()) : associe() && mesRestos().every(r => limite(r.nom)) ? mesRestos().flatMap(r => limite(r.nom)) : null; return Object.entries(CONFIG.envois).filter(([k]) => !l || l.includes(k)); };

function dateParDefaut(){
  // heure de Paris, quel que soit le réglage du téléphone ; avant 6h du matin = service de la veille
  const d = new Date(Date.now() - 6 * 3600e3);
  try { return new Intl.DateTimeFormat("en-CA", {timeZone:"Europe/Paris", year:"numeric", month:"2-digit", day:"2-digit"}).format(d); }
  catch(e) { return iso(d); }
}
const esc = s => String(s ?? "").replace(/[&<>"']/g, m => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const visible = f => !f.si || !!f.si(v);
function sauver(){ try { localStorage.setItem(KEY, JSON.stringify(brouillons)); } catch(e) {} }
function logo(nom){ const r = CONFIG.restaurants.find(x => x.nom === nom); return r && r.logo ? r.logo : ""; }
function couleur(nom){ const r = CONFIG.restaurants.find(x => x.nom === nom); return r ? r.couleur : "#212221"; }
function enTete(sur, titre, sub, retour, avecLogo){
  $("#vue-comme").hidden = true; $("#bascule-site").hidden = true; document.querySelector("header").classList.remove("avec-vue");
  $("#sur").textContent = sur;
  const lg = avecLogo && logo(titre);   // logo seulement sur l'accueil ; ailleurs, le nom écrit
  document.querySelector("header").classList.toggle("avec-logo", !!lg);
  $("#sur").hidden = !!lg;   // logo affiché : plus besoin de « Flash JBG »
  if (lg) $("#titre").innerHTML = `<img class="logo-titre" src="${logo(titre)}" alt="${esc(titre)}">`; else $("#titre").textContent = titre; $("#sub").textContent = sub || "";
  $("#retour").hidden = !retour;
  if (retour) $("#retour").textContent = typeof retour === "string" ? retour : "← Autres envois";
}


