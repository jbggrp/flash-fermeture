/* ---------- Récap midi : saisi au Flash 16h, repris tout seul dans le Flash fermeture du même restaurant et du même jour ----------
   (Léo 11/12 pour le CA midi ; 18/12 : tout le récap midi, pour éviter les copier-coller : CA, couverts, CM, TM et commentaire du midi).
   Source 1 : l'historique (dernier Flash 16h envoyé, lu par le script des demandes : ?midi=1). Source 2 (hors ligne, script pas à jour) :
   ce qui a été tapé au Flash 16h sur ce téléphone. Gardé ici : {"restaurant|date": {ca_midi, cv_midi, cm, ticket, comm16}}.
   Chaque case est pré-remplie tant que le manager ne l'a pas changée (elle reste modifiable). */
const KEY_MIDI = "flash-jbg-proto-camidi";
const REPRISE_16H = {ca_midi:"ca_midi", cv_midi:"cv_midi", cm_midi:"cm", ticket_midi:"ticket", midi:"comm16"};   // case du Flash fermeture -> case du Flash 16h
const lireMidi = () => { try { return JSON.parse(localStorage.getItem(KEY_MIDI)) || {}; } catch(e) { return {}; } };
function recapMidi16h(){
  const x = lireMidi()[v.restaurant + "|" + v.date];
  if (x === undefined || x === null) return null;
  return typeof x === "object" ? x : {ca_midi: String(x)};   // ancien format : le CA midi seul
}
function noterCaMidi(){
  if (type !== "flash16" || !v.restaurant || !v.date) return;
  const m = lireMidi(), k = v.restaurant + "|" + v.date, r = {};
  Object.values(REPRISE_16H).forEach(id => { const x = String(v[id] ?? "").trim(); if (x !== "") r[id] = x; });
  if (Object.keys(r).length) m[k] = r; else delete m[k];
  Object.keys(m).forEach(x => { if (x.split("|")[1] < v.date) delete m[x]; });   // on ne garde que le jour en cours
  try { localStorage.setItem(KEY_MIDI, JSON.stringify(m)); } catch(e) {}
}
const midiDemande = {};   // une seule lecture de l'historique par restaurant et par jour
async function chargerCaMidi(resto, date){
  const k = resto + "|" + date;
  if (!session || !CONFIG.urlGroupes || midiDemande[k]) return;
  midiDemande[k] = true;
  try {
    const r = await fetch(CONFIG.urlGroupes + "?midi=1&code=" + encodeURIComponent(session.c) + "&restaurant=" + encodeURIComponent(resto) + "&date=" + date).then(r => r.json());
    if (!r.ok) return;
    const rec = {};
    if (r.ca !== null && r.ca !== undefined) rec.ca_midi = String(r.ca);
    Object.entries(r.champs || {}).forEach(([id, x]) => { if (Object.values(REPRISE_16H).includes(id) && x !== null && x !== undefined && String(x).trim() !== "") rec[id] = String(x); });
    if (!Object.keys(rec).length) return;
    const m = lireMidi();
    m[k] = rec;
    try { localStorage.setItem(KEY_MIDI, JSON.stringify(m)); } catch(e) {}
    if (type === "fermeture" && v.restaurant === resto && v.date === date) rendu();
  } catch(e) { delete midiDemande[k]; }
}
function appliquerCaMidi(){
  if (type !== "fermeture") return;
  if (v.restaurant && v.date) chargerCaMidi(v.restaurant, v.date);
  const rec = recapMidi16h() || {};
  if (v.caMidiAuto !== undefined){ v.repris16 = {ca_midi: v.caMidiAuto}; delete v.caMidiAuto; }   // brouillon d'avant le 18/12
  const auto = v.repris16 || {};
  Object.entries(REPRISE_16H).forEach(([id, src]) => {
    const x = rec[src] ?? null, vide = String(v[id] ?? "").trim() === "", estAuto = auto[id] !== undefined && v[id] === auto[id];
    if (x !== null && (vide || estAuto)){ v[id] = x; auto[id] = x; }
    else if (x === null && estAuto){ v[id] = ""; delete auto[id]; }   // autre restaurant / autre jour : plus de Flash 16h
  });
  if (Object.keys(auto).length) v.repris16 = auto; else delete v.repris16;
}
