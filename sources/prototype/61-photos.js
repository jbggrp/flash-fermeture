/* Photos gardées sur le téléphone (IndexedDB) pour la journée : si iPhone recharge la page, elles reviennent */
const PHOTOS_DB = "flash-jbg-proto-photos";
function basePhotos(){ return new Promise((ok, ko) => { const q = indexedDB.open(PHOTOS_DB, 1); q.onupgradeneeded = () => q.result.createObjectStore("p"); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); }); }
async function photoGarder(id, file){
  try { const db = await basePhotos(); db.transaction("p", "readwrite").objectStore("p").put({jour: dateParDefaut(), blob: file, nom: file.name, mime: file.type}, id); } catch(e) {}
}
async function photosOublier(ids){
  try { const db = await basePhotos(), st = db.transaction("p", "readwrite").objectStore("p"); ids.forEach(id => st.delete(id)); } catch(e) {}
}
async function photosReprendre(){
  try {
    const db = await basePhotos(), jour = dateParDefaut();
    const tout = await new Promise((ok, ko) => { const st = db.transaction("p", "readwrite").objectStore("p"), res = {}, q = st.openCursor();
      q.onsuccess = () => { const c = q.result; if (!c) return ok(res); if (c.value && c.value.jour === jour) res[c.key] = c.value; else c.delete(); c.continue(); };
      q.onerror = () => ko(q.error); });
    let n = 0;
    Object.entries(tout).forEach(([id, x]) => { if (photos[id] || !x.blob) return;
      const file = new File([x.blob], x.nom || id + ".jpg", {type: x.mime || "image/jpeg"});
      photos[id] = {file, url: URL.createObjectURL(file)}; n++; });
    if (n && type && document.body.classList.contains("formulaire") && !$("#modal").classList.contains("open")) { rendu(); verifierPhotosDifferentes(); }
  } catch(e) {}
}

function majAide(id){
  const f = champs.find(x => x.id === id), el = $("#f-" + id); if (!f || !el || (f.type !== "jour" && f.type !== "tel" && f.type !== "dateLibre" && id !== "ca_midi")) return;
  let a = el.querySelector(".aide"); const t = aideDe(f);
  if (!t){ if (a) a.remove(); return; }
  if (!a){ a = document.createElement("div"); a.className = "aide"; el.insertBefore(a, el.querySelector(".miss")); }
  a.textContent = t;
}

async function compresser(file, nom){
  try {
    const img = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const cv = document.createElement("canvas"); cv.width = Math.round(img.width*k); cv.height = Math.round(img.height*k);
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    const blob = await new Promise(r => cv.toBlob(r, "image/jpeg", 0.85));
    return blob ? new File([blob], nom + ".jpg", {type:"image/jpeg"}) : file;
  } catch(e) { return file; }
}

function rempli(f){
  if (!visible(f) || opt(f)) return true;
  const x = v[f.id];
  if (f.type === "photo") return !!photos[f.id];
  if (f.type === "liste") return !!x && !choixResto;
  if (f.type === "boutons") return !!x?.r && (x.r !== f.detailSi || !!x.d?.trim());
  if (f.type === "jour") return /^\d{4}-\d{2}-\d{2}$/.test(String(x ?? "")) && x >= dateParDefaut();
  if (f.type === "dateLibre") return /^\d{4}-\d{2}-\d{2}$/.test(String(x ?? "")) && (f.id !== "fin" || !v.debut || x >= v.debut);
  if (f.type === "tel") return String(x ?? "").replace(/\D/g, "").length >= 10;
  if (f.type === "nombre"){
    if (x === undefined || String(x).trim() === "" || isNaN(+x)) return false;
    return +x >= (f.min ?? 0) && (f.max === undefined || +x <= f.max);
  }
  return !!String(x ?? "").trim();
}
// optionnel peut être une fonction (ex. ligne facultative, mais complète dès qu'on commence à la remplir)
function opt(f){ return typeof f.optionnel === "function" ? !!f.optionnel(v) : !!f.optionnel; }
const compte = f => visible(f) && !opt(f);

function calculs(){
  const n = k => +v[k] || 0, ca = n("ca_matin") + n("ca_midi") + n("ca_soir"), cv = n("cv_midi") + n("cv_soir");
  // couvert moyen de la journée (historique siège) : moyenne midi/soir pondérée par les couverts
  const cm = type === "fermeture" ? (cv ? (n("cm_midi") * n("cv_midi") + n("cm_soir") * n("cv_soir")) / cv : 0) : n("cm");
  return {ca, cv, cm, ecart: ca - n("objectif"), ecartCumul: n("ca_cumul") - n("obj_cumul"), montant: Math.round(n("budget") * n("pax"))};   // couvert moyen saisi par le manager (Cashpad)
}

function maj(){
  appliquerCumul(); { const i = $("#ca_cumul"); if (i && v.cumulAuto) i.value = v.ca_cumul; }
  noterCaMidi(); sauver();
  const r = CONFIG.restaurants.find(x => x.nom === v.restaurant);
  document.documentElement.style.setProperty("--c", r ? r.couleur : "#212221");
  enTete(`${envoi().emoji} ${envoi().titre}`, r ? r.nom : "Groupe JBG", v.date ? dateLongue(v.date) : "", estAppli() ? (envoi().parent ? "← " + CONFIG.pages[envoi().parent].titre : "← Accueil") : "← Flash");
  let ok = 0, total = 0;
  champs.forEach(f => {
    const vis = visible(f), d = rempli(f), el = $("#f-"+f.id);
    el.classList.toggle("cache", !vis); el.classList.toggle("done", vis && d && !opt(f));
    if (compte(f)){ total++; if (d) ok++; }
  });
  sections.forEach((s,i) => {
    const vs = s.champs.filter(compte), fait = vs.filter(rempli).length, el = $("#cpt-"+i);
    el.textContent = fait === vs.length ? "✓ Complet" : `${fait} / ${vs.length}`; el.classList.toggle("fini", fait === vs.length);
  });
  const reste = total - ok;
  $("#pg").style.width = (total ? ok / total * 100 : 0) + "%";
  $("#compte").textContent = `${ok} / ${total}`;
  const phManque = photosManquantes(), phIdem = !phManque.length && photosIdentiques;
  $("#reste").textContent = phManque.length ? `📸 Photo obligatoire : ${phManque.join(" + ")}`
    : phIdem ? "📸 Les 2 photos sont identiques : reprendre chaque photo"
    : reste ? `Encore ${reste} élément${reste>1?"s":""} à remplir` : "Tout est rempli 👍";
  $("#reste").classList.toggle("alerte", !!(phManque.length || phIdem));
  $("#valider").disabled = reste > 0 || phIdem;
  $("#valider").textContent = type === "hebdo" ? "Créer le PDF" : estDemande() ? "Enregistrer la demande" : `Valider : ${envoi().titre}`;
  const k = $("#calc-cumul");
  if (k){ const x = cumulHebdo(v), au = x && new Date(x.au + "T12:00").toLocaleDateString("fr-FR", {day:"numeric", month:"long"});
    const e = x && x.ca !== null && x.obj !== null ? x.ca - x.obj : null;
    k.innerHTML = `<div><b>${x && x.ca !== null ? eur(x.ca) : "—"}</b><span>CA cumulé du mois TTC</span></div><div><b>${x && x.obj !== null ? eur(x.obj) : "—"}</b><span>🎯 CA cumulé TTC</span></div><div><b>${e === null ? "—" : (e >= 0 ? "✅ " : "❌ ") + signe(e) + " €"}</b><span>Écart</span></div>`;
    $("#cumul-note").textContent = x ? `Automatique : du 1er au ${au} inclus (Flash fermeture, sinon Cashpad).` : "Choisis les dates.";
  }
  if ($("#ref-hebdo")) $("#ref-hebdo").innerHTML = blocReferences(v);
  const c = calculs(), el = $("#calc");
  if (el && type === "groupe") el.innerHTML = `<div><b>${+v.pax || "—"}</b><span>Participants</span></div><div><b>${c.montant ? eur(c.montant) : "—"}</b><span>Montant estimé TTC</span></div>`;
  else if (el) el.innerHTML = `<div><b>${eur(c.ca)}</b><span>CA total TTC</span></div>`
    + (champs.some(f => f.id === "objectif") ? `<div><b>${String(v.objectif??"").trim() ? (c.ecart>=0?"✅ ":"❌ ") + signe(c.ecart) + " €" : "—"}</b><span>Écart au 🎯 (TTC)</span></div>` : "")
    + (champs.some(f => f.id === "ca_cumul" && visible(f)) ? `<div><b>${String(v.ca_cumul??"").trim() && String(v.obj_cumul??"").trim() ? (c.ecartCumul>=0?"✅ ":"❌ ") + signe(c.ecartCumul) + " €" : "—"}</b><span>Écart cumulé du mois (TTC)</span></div>` : "")
    + `<div><b>${c.cv}</b><span>Couverts</span></div>`;
}

/* Photos obligatoires (Let's start) : liste des photos manquantes, et contrôle que ce ne sont pas 2 fois la même */
const photosExigees = () => (envoi()?.photosObligatoires || []).map(id => champs.find(f => f.id === id)).filter(Boolean);
const photosManquantes = () => photosExigees().filter(f => !photos[f.id]).map(f => f.label.toLowerCase());
let photosIdentiques = false;
async function verifierPhotosDifferentes(){
  const fs = photosExigees().map(f => photos[f.id]?.file).filter(Boolean);
  let idem = false;
  for (let i = 0; i < fs.length && !idem; i++) for (let j = i + 1; j < fs.length && !idem; j++){
    if (fs[i].size !== fs[j].size) continue;
    try { const [a, b] = await Promise.all([fs[i].arrayBuffer(), fs[j].arrayBuffer()]);
      const x = new Uint8Array(a), y = new Uint8Array(b); idem = x.every((o, k) => o === y[k]); } catch(e) {}
  }
  if (idem !== photosIdentiques){ photosIdentiques = idem; if (type) maj(); }
}
const photosJointes = () => champs.filter(f => f.type === "photo" && visible(f) && photos[f.id]).map(f => photos[f.id].file);

$("#retour").addEventListener("click", () => {
  if (document.body.classList.contains("mode-siege")){ document.body.classList.remove("mode-siege"); return ecranDossierHisto(); }   // historique des Flash → dossier Historique
  if (type && !estAppli()) ecranRecaps();
  else if (type && CONFIG[type].parent){ const par = CONFIG[type].parent; type = null; ecranPage(par); }   // feuille de caisse → Administratif
  else if (!type && ecran === "page" && pageOuverte === "recettes" && recVue){ const r = recVue.startsWith("edit:") ? recVue.slice(5) : ""; brouRec = null; recVue = r; ecranPage("recettes"); }   // formulaire → fiche → liste
  else if (!type && ecran === "page" && pageOuverte === "postes" && ficheOuverte){ ficheOuverte = ""; ecranPage("postes"); }   // fiche → liste des fiches
  else if (!type && ecran === "page" && pageOuverte === "controle" && controleOuvert){ controleOuvert = ""; ecranPage("controle"); }   // un contrôle → liste des contrôles
  else if (!type && ecran === "page" && (CONFIG.pages[pageOuverte] || {}).parent) ecranPage(CONFIG.pages[pageOuverte].parent);   // dossier → Administratif
  else if (!type && ecran === "histo-hebdo") ecranDossierHisto();   // Fiches hebdo → dossier Historique
  else accueil();
});
$("#valider").addEventListener("click", () => {
  if (champs.some(f => !rempli(f)) || photosManquantes().length || photosIdentiques) { document.body.classList.add("show-miss"); return; }
  const msg = envoi().message(v, calculs());
  $("#apercu").textContent = msg;
  $("#modal h3").textContent = estAppli() ? envoi().titre : "Prêt à envoyer";
  $("#nouveau").textContent = type === "hebdo" ? "Nouvelle fiche (vide)" : type === "achat" ? "Demander un autre produit" : type === "groupe" ? "Nouvelle demande" : "C'est envoyé : nouveau flash";
  $("#fermer").textContent = type === "hebdo" ? "Revenir à la fiche" : estDemande() ? "Revenir à la demande" : "Revenir au formulaire";
  $("#copier").hidden = false; $(".wa-fond").classList.remove("neutre"); $(".wa-fond").hidden = false;
  $("#pdf-partager").hidden = true; $("#pdf-telecharger").hidden = true;
  if (type === "hebdo"){
    ["#wa","#tout","#envoyer-photo","#rappel","#copier"].forEach(s => $(s).hidden = true);
    $(".wa-fond").hidden = true;
    $("#modal").classList.add("open");
    return creerPdfHebdo();
  }
  if (estDemande()){
    ["#wa","#tout","#envoyer-photo","#rappel","#copier"].forEach(s => $(s).hidden = true);   // pas de WhatsApp : la demande va seulement dans le fichier
    $(".wa-fond").classList.add("neutre");
    $("#modal").classList.add("open");
    return enregistrerDemande(msg);
  }
  $("#wa").href = "https://wa.me/?text=" + encodeURIComponent(msg);
  const ph = photosJointes(), avant = !!(envoi().photosAvant && ph.length), n = ph.length;
  $("#wa").hidden = false;
  $("#envoyer-photo").hidden = !n;
  $("#envoyer-photo").style.order = avant ? -1 : 0;
  $("#envoyer-photo").textContent = (avant ? "1. " : "") + (n > 1 ? `Envoyer les ${n} photos` : "Envoyer la photo");
  $("#wa").textContent = avant ? "2. Puis envoyer le message" : "Envoyer le message sur WhatsApp";
  // WhatsApp coupe la légende d'une photo à 1 024 caractères : un message plus long (Flash fermeture) part à part, en entier
  // iPhone : WhatsApp ne garde que la photo et jette le texte (constaté le 22/12) → un seul bouton qui enchaîne : les photos,
  // puis WhatsApp rouvert tout seul avec le vrai texte (image unique avec le texte dedans refusée par Léo le 24/12).
  // Sauf le Flash fermeture (Léo 22/12), qui garde ses 2 boutons.
  const enchaine = avant && IPHONE && partageFichiers(ph);
  photosParties = false; arreterEnchaine();
  $("#envoyer-photo").classList.replace("sec", "wa");
  const unClic = enchaine || (n > 0 && !IPHONE && msg.length <= LEGENDE_MAX && partageTout(ph, msg));
  // Un seul bouton quand le téléphone sait partager photos + message d'un coup ; sinon envoi en 2 fois
  $("#tout").hidden = !unClic;
  $("#tout").textContent = n > 1 ? `Envoyer les ${n} photos + le message` : "Envoyer la photo + le message";
  $("#tout").style.order = -2;
  if (unClic) { $("#wa").hidden = true; $("#envoyer-photo").hidden = true; }
  const long = n > 0 && !avant && msg.length > LEGENDE_MAX;   // message trop long pour une légende : 1. le message, 2. la photo
  if (long){ $("#wa").style.order = -1; $("#wa").textContent = "1. Envoyer le message sur WhatsApp"; $("#envoyer-photo").textContent = n > 1 ? `2. Puis envoyer les ${n} photos` : "2. Puis envoyer la photo"; }
  else $("#wa").style.order = 0;
  $("#rappel").hidden = !n;
  $("#rappel").textContent = unClic ? "📸 Un seul clic : choisis le groupe WhatsApp, le message part avec les photos."
    : long ? `📸 Message trop long pour partir avec ${n > 1 ? "les photos" : "la photo"} (WhatsApp le couperait) : envoie d'abord le message, puis ${n > 1 ? "les photos" : "la photo"} dans le même groupe.`
    : avant ? `📸 Envoie d'abord ${n > 1 ? "les photos" : "la photo"} dans le groupe, puis reviens ici envoyer le message dans le même groupe.`
    : `📸 Envoie d'abord le message, puis ${n > 1 ? "les photos" : "la photo"} dans le même groupe.`;
  verrouMessage(photosExigees().length > 0);
  if (unClic && ANDROID && n > 1) preparerMontage(ph).catch(() => {});
  $("#tout").disabled = false;
  if (enchaine){
    $("#rappel").textContent = `📸 Un seul bouton : choisis le groupe pour ${n > 1 ? "les photos" : "la photo"}, puis reviens ici quelques secondes : WhatsApp s'ouvre avec le message. Choisis le même groupe.`;
    if (n > 1){   // le partage doit partir tout de suite au clic : les photos sont groupées avant
      const pret = () => { if ($("#apercu").textContent === msg) $("#tout").disabled = false; };
      $("#tout").disabled = true;
      preparerMontage(ph).then(pret, pret);   // en cas d'échec : photos envoyées séparément
    }
  }
  $("#modal").classList.add("open");
  enregistrer(msg);
});

