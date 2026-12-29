/* ---------- Listes lentes (annuaire, fiches hebdo) : copie gardée sur l'appareil + préchargement (14/12/2026) ----------
   L'écran s'affiche tout de suite avec la dernière copie connue, puis se met à jour en silence quand le script répond.
   Le préchargement part dès l'accueil, pour que la 1re ouverture soit déjà prête. */
const KEY_LISTES = "flash-jbg-proto-liste-";
function lireListe(nom){ try { const x = JSON.parse(localStorage.getItem(KEY_LISTES + nom)); return x && session && x.c === session.c ? x.d : null; } catch(e) { return null; } }
function garderListe(nom, d){ try { localStorage.setItem(KEY_LISTES + nom, JSON.stringify({c: session.c, d})); } catch(e) {} }
function oublierListes(){ try { Object.keys(localStorage).filter(k => k.startsWith(KEY_LISTES)).forEach(k => localStorage.removeItem(k)); } catch(e) {} }
const appelsEnCours = {};   // un seul appel à la fois par liste (préchargement + ouverture = 1 appel)
function appelListe(nom, url){
  if (!appelsEnCours[nom]) appelsEnCours[nom] = fetch(url).then(r => r.json())
    .then(r => { if (!r.ok) throw new Error(r.erreur || "refus"); return r; })
    .finally(() => { delete appelsEnCours[nom]; });
  return appelsEnCours[nom];
}
const urlAnnuaire = () => `${CONFIG.urlContacts}?annuaire=1&code=${encodeURIComponent(session.c)}`;
const urlHebdo = () => `${CONFIG.urlGroupes}?hebdo=1&code=${encodeURIComponent(session.c)}${CONFIG.baseDemandes ? "&base=" + CONFIG.baseDemandes : ""}`;
const nomHebdo = () => "hebdo-" + (CONFIG.baseDemandes || "test");
async function rafraichirAnnuaire(){
  const r = await appelListe("annuaire", urlAnnuaire());
  const neuf = r.contacts || [], change = JSON.stringify(neuf) !== JSON.stringify(contactsAnnuaire);
  contactsAnnuaire = neuf; garderListe("annuaire", neuf); return change;
}
async function rafraichirHebdo(){
  const r = await appelListe(nomHebdo(), urlHebdo());
  const neuf = r.fiches || [], change = JSON.stringify(neuf) !== JSON.stringify(fichesHebdo);
  fichesHebdo = neuf; garderListe(nomHebdo(), neuf); return change;
}
/* ---------- Cache rapide (Léo 18/12) : historique des Flash et PDF d'Objectif/Analyse gardés sur l'appareil (IndexedDB) ----------
   Les tuiles s'ouvrent tout de suite avec la dernière copie ; le script Google est relu en silence derrière. */
const CACHE_DB = "flash-jbg-proto-cache";
let cacheDb = null;
function cacheBase(){
  if (!cacheDb) cacheDb = new Promise((ok, ko) => { const q = indexedDB.open(CACHE_DB, 1); q.onupgradeneeded = () => q.result.createObjectStore("k"); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); })
    .catch(e => { cacheDb = null; throw e; });
  return cacheDb;
}
async function cacheLire(k){
  try { const db = await cacheBase(); return await new Promise(ok => { const q = db.transaction("k").objectStore("k").get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(undefined); }); }
  catch(e) { return undefined; }
}
async function cacheEcrire(k, v){
  try { const db = await cacheBase(); await new Promise(ok => { const t = db.transaction("k", "readwrite"); t.objectStore("k").put(v, k); t.oncomplete = t.onerror = t.onabort = () => ok(); }); } catch(e) {}
}
async function cacheVider(){
  try { const db = await cacheBase(); await new Promise(ok => { const t = db.transaction("k", "readwrite"); t.objectStore("k").clear(); t.oncomplete = t.onerror = t.onabort = () => ok(); }); } catch(e) {}
}
// PDF d'Objectif/Analyse : téléchargé une seule fois, puis ouvert depuis l'appareil
const clePdf = f => "pdf|" + session.c + "|" + f.id + "|" + (f.taille || "");
const pdfsEnCours = {};
function pdfRecap(f){
  const k = clePdf(f);
  if (!pdfsEnCours[k]) pdfsEnCours[k] = (async () => {
    const deja = await cacheLire(k); if (deja) return deja;
    const r = await fetch(`${CONFIG.urlRecaps}?code=${encodeURIComponent(session.c)}&id=${encodeURIComponent(f.id)}`).then(x => x.json());
    if (!r.ok) throw new Error(r.erreur || "refus");
    const octets = Uint8Array.from(atob(r.pdf), c => c.charCodeAt(0));
    await cacheEcrire(k, octets); return octets;
  })().finally(() => { delete pdfsEnCours[k]; });
  return pdfsEnCours[k];
}
// Téléchargement en fond, 2 à la fois, des PDF pas encore sur l'appareil
let filePdfs = [], pdfsActifs = 0;
function prechargerPdfs(liste){
  if (!CONFIG.urlRecaps || !session) return;
  const c = session.c;
  filePdfs = liste.slice(0, 120).map(f => ({f, c}));
  const suivant = () => {
    if (pdfsActifs >= 2 || !filePdfs.length) return;
    const {f, c: cx} = filePdfs.shift(); if (!session || session.c !== cx) return suivant();
    pdfsActifs++;
    pdfRecap(f).catch(() => {}).finally(() => { pdfsActifs--; suivant(); });
    suivant();
  };
  suivant();
}
// Fiches d'Objectif/Analyse à préparer : un restaurant = ses fiches des 2 derniers mois ; le siège = le mois affiché (à l'ouverture de la page)
function pdfsAPrecharger(){
  const resto = restoVu(); if (!resto || !fichesRecap) return [];
  const siennes = fichesRecap.filter(f => f.resto === resto), mois = [...new Set(siennes.map(f => f.mois))].sort().reverse().slice(0, 2);
  return siennes.filter(f => mois.includes(f.mois));
}
async function rafraichirRecap(){
  const r = await appelListe("recap", `${CONFIG.urlRecaps}?code=${encodeURIComponent(session.c)}`);
  const neuf = r.fiches || [], change = JSON.stringify(neuf) !== JSON.stringify(fichesRecap);
  fichesRecap = neuf; garderListe("recap", neuf); return change;
}
let dernierPrechargement = 0;
function prechargerListes(){
  if (!session || !CONFIG.urlGroupes || Date.now() - dernierPrechargement < 60000) return;   // au plus 1 fois par minute
  dernierPrechargement = Date.now();
  chargerEstimeHebdo();
  renvoyerHebdos();
  if (CONFIG.accueil.pages.includes("annuaire")) rafraichirAnnuaire().catch(() => {});
  if (tuilesAccueil(verrouille() ? session.resto : "").siege){ rafraichirHebdo().catch(() => {}); if (!associe()) prechargerBureau(); prechargerHistorique(); }
  if (siegeReel()){ chargerUtilisateurs().catch(() => {}); chargerContactsControle().catch(() => {}); }
  if (CONFIG.urlRecaps && tuilesAccueil(restoVu()).pages.includes("recap")){
    if (!fichesRecap) fichesRecap = lireListe("recap");
    rafraichirRecap().catch(() => {}).finally(() => prechargerPdfs(pdfsAPrecharger()));
  }
}
// Bureau : même appel « connexion » que la page Bureau, rangé dans sa session (équipe + état des fiches du mois)
function prechargerBureau(){
  const d = new Date(); if (d.getDate() <= 10) d.setMonth(d.getMonth() - 1);
  const mois = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"), c = session.c;
  fetch(CONFIG.urlGroupes, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body: JSON.stringify({action: "bureau", op: "connexion", code: c, mois})})
    .then(r => r.json()).then(r => {
      if (!r || !r.ok || !session || session.c !== c) return;
      let bs = null; try { bs = JSON.parse(localStorage.getItem("flash-jbg-proto-bureau")); } catch(e) {}
      if (!bs || bs.c !== c) bs = {c, nom: "Siège", fiche: "", siege: true, equipe: [], depuisSiege: true};
      ["nom", "fiche", "responsable", "siege", "equipe"].forEach(k => bs[k] = r[k]); bs.charge = true; bs.etats = {mois, etats: r.etats || {}};
      try { localStorage.setItem("flash-jbg-proto-bureau", JSON.stringify(bs)); } catch(e) {}
    }).catch(() => {});
}

