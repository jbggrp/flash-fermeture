/* Let's start : impossible d'envoyer le message seul. Pas de « Copier le message », et le bouton du message
   reste verrouillé tant que les photos n'ont pas été partagées (envoi en 2 fois de secours). */
function verrouMessage(on){
  const w = $("#wa");
  w.classList.toggle("verrou", on); w.setAttribute("aria-disabled", on ? "true" : "false");
  if (on){ $("#copier").hidden = true; if (!w.hidden && !$("#envoyer-photo").hidden) w.textContent = "🔒 2. Puis envoyer le message"; }
}
$("#wa").addEventListener("click", e => {
  if (!$("#wa").classList.contains("verrou")) return;
  e.preventDefault(); e.stopImmediatePropagation();
  $("#rappel").hidden = false;
  $("#rappel").textContent = "⛔ Envoi des photos obligatoire avant le message : appuyer d'abord sur le bouton « 1. ».";
}, true);

// Android : le lien wa.me échoue souvent (message long, appli installée sur l'écran d'accueil).
// On passe par le menu de partage du téléphone, sinon on ouvre WhatsApp directement.
const ANDROID = /Android/i.test(navigator.userAgent);
// iPhone et iPad (un iPad récent se présente comme un Mac, mais tactile)
const IPHONE = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
$("#wa").addEventListener("click", async e => {
  if (IPHONE){   // ouvre WhatsApp directement, message déjà écrit (wa.me passait par une page web intermédiaire)
    e.preventDefault();
    location.href = "whatsapp://send?text=" + encodeURIComponent($("#apercu").textContent);
    return;
  }
  if (!ANDROID) return;
  e.preventDefault();
  const msg = $("#apercu").textContent;
  if (navigator.share) {
    try { await navigator.share({text: msg}); return; }
    catch(err) { if (err.name === "AbortError") return; }
  }
  location.href = "whatsapp://send?text=" + encodeURIComponent(msg);
});

const LEGENDE_MAX = 1000;   // marge sous la limite WhatsApp (1 024)
function partageTout(files, text){ try { return !!(navigator.canShare && navigator.canShare({files, text})); } catch(e) { return false; } }
// Photos + message en un seul envoi (le message devient la légende des photos)
function montrerSecours(){
  const n = photosJointes().length;
  $("#tout").hidden = true;
  $("#wa").hidden = false;
  $("#envoyer-photo").hidden = !n;
  if (photosExigees().length) verrouMessage(true);
}
/* Android : dans un groupe WhatsApp, plusieurs photos + texte arrivent en photos séparées, chacune avec le message
   en légende. On assemble donc les photos en une seule image (même mise en page qu'un album WhatsApp :
   la 1re en grand, les autres en dessous) : une photo, un message, comme sur iPhone. */
let montage = null;   // {cle, file} préparé à l'ouverture de la fenêtre d'envoi (le partage doit partir tout de suite au clic)
async function imagePhoto(file){
  try { return await createImageBitmap(file, {imageOrientation: "from-image"}); }
  catch(e) { return await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = URL.createObjectURL(file); }); }
}
async function preparerMontage(files){
  const cle = files.map(f => f.name + f.size + f.lastModified).join("|");
  if (montage && montage.cle === cle) return montage;
  const imgs = await Promise.all(files.map(imagePhoto));
  const L = 1600, G = 8, haut = imgs[0], bas = imgs.slice(1);
  const h1 = Math.round(L * Math.min(haut.height / haut.width, 1.8));   // feuille de match : quasi jamais recadrée
  const lb = Math.floor((L - G * (bas.length - 1)) / bas.length);
  const h2 = bas.length ? Math.round(Math.max(...bas.map(i => lb * Math.min(i.height / i.width, 1.4)))) : 0;
  const c = document.createElement("canvas"); c.width = L; c.height = h1 + (bas.length ? G + h2 : 0);
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  const poser = (img, dx, dy, w, h) => {   // recadrage centré, sans déformer
    const r = Math.max(w / img.width, h / img.height), sw = w / r, sh = h / r;
    x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, dx, dy, w, h);
  };
  poser(haut, 0, 0, L, h1);
  bas.forEach((img, k) => poser(img, k * (lb + G), h1 + G, k === bas.length - 1 ? L - k * (lb + G) : lb, h2));
  const blob = await new Promise(ok => c.toBlob(ok, "image/jpeg", 0.88));
  if (!blob) throw new Error("montage");
  montage = {cle, file: new File([blob], "photos-" + Date.now() + ".jpg", {type: "image/jpeg"})};
  return montage;
}
/* iPhone (Let's start, Avant midi) : photos et message réunis dans UNE seule image, partagée en un clic.
   En haut le titre à la couleur du restaurant, puis les photos groupées et entières (jamais recadrées), puis les chiffres. */
let carte = null;   // {cle, file} préparée à l'ouverture de la fenêtre d'envoi
const cleCarte = (msg, photos) => msg + "|" + photos.map(f => f.name + f.size + f.lastModified).join("|");
async function preparerCarte(msg, photos){
  const cle = cleCarte(msg, photos);
  if (carte && carte.cle === cle) return carte;
  const imgs = await Promise.all(photos.map(imagePhoto)), n = imgs.length;
  // WhatsApp réduit les images à environ 1 600 px de côté : largeur et hauteur maximales choisies pour rester lisible
  const W = n > 1 ? 1600 : 1200, HMAX = n > 1 ? 2000 : 1600, u = W / 1200;
  const M = 48 * u, G = 14 * u, HT = 74 * u, HL = 58 * u;   // marge, espace entre photos, hauteur du titre et d'une ligne
  const police = (t, gras) => `${gras ? 700 : 400} ${Math.round(t * u)}px -apple-system, "Helvetica Neue", Arial, sans-serif`;
  const lignes = msg.split("\n"), trait = lignes.indexOf(L);
  const titre = lignes[0].replace(/\*/g, ""), infos = lignes.slice(1, trait), corps = lignes.slice(trait + 1);
  const hTete = 2 * 36 * u + HT + 50 * u, hCorps = 2 * 40 * u + HL * corps.length;
  // Photos côte à côte ; à partir de 3, la 1re en grand à gauche et les autres empilées à droite
  const LP = W - 2 * G, HP = HMAX - hTete - hCorps - 2 * G, ratios = imgs.map(i => i.width / i.height);
  let cadres;   // [x, y, largeur, hauteur]
  if (n < 3){
    const h = Math.min((LP - G * (n - 1)) / ratios.reduce((t, r) => t + r, 0), HP);
    let px = 0; cadres = ratios.map(r => { const k = [px, 0, r * h, h]; px += r * h + G; return k; });
  } else {
    const inv = ratios.slice(1).reduce((t, r) => t + 1 / r, 0), g = G * (n - 2);   // colonne de droite : largeur d, hauteur d * inv + g
    const d = Math.min((LP - G - ratios[0] * g) / (1 + ratios[0] * inv), (HP - g) / inv), h = d * inv + g;
    let py = 0; cadres = [[0, 0, ratios[0] * h, h], ...ratios.slice(1).map(r => { const k = [ratios[0] * h + G, py, d, d / r]; py += d / r + G; return k; })];
  }
  const lPhotos = Math.max(...cadres.map(k => k[0] + k[2])), hPhotos = Math.max(...cadres.map(k => k[1] + k[3]));
  const c = document.createElement("canvas"), x = c.getContext("2d");
  c.width = W; c.height = Math.round(hTete + 2 * G + hPhotos + hCorps);
  x.fillStyle = "#fff"; x.fillRect(0, 0, W, c.height);
  x.fillStyle = (CONFIG.restaurants.find(r => r.nom === v.restaurant) || {}).couleur || "#222"; x.fillRect(0, 0, W, hTete);
  x.textBaseline = "middle"; x.fillStyle = "#fff";
  x.font = police(54, true); x.fillText(titre, M, 36 * u + HT / 2, W - 2 * M);
  x.font = police(36, false); x.fillText(infos.join("   "), M, 36 * u + HT + 25 * u, W - 2 * M);
  const dx = (W - lPhotos) / 2, dy = hTete + G, R = 18 * u;
  cadres.forEach(([px, py, w, h], k) => {   // coins arrondis
    const X = dx + px, Y = dy + py;
    x.save(); x.beginPath(); x.moveTo(X + R, Y);
    x.arcTo(X + w, Y, X + w, Y + h, R); x.arcTo(X + w, Y + h, X, Y + h, R); x.arcTo(X, Y + h, X, Y, R); x.arcTo(X, Y, X + w, Y, R);
    x.clip(); x.drawImage(imgs[k], X, Y, w, h); x.restore();
  });
  x.fillStyle = "#16181a"; x.font = police(44, true);
  corps.forEach((l, k) => x.fillText(l, M, dy + hPhotos + G + 40 * u + HL * (k + 0.5), W - 2 * M));
  const blob = await new Promise(ok => c.toBlob(ok, "image/jpeg", 0.9));
  if (!blob) throw new Error("carte");
  return carte = {cle, file: new File([blob], "flash-" + Date.now() + ".jpg", {type: "image/jpeg"})};
}
function fichiersAPartager(files){
  if (!ANDROID || files.length < 2) return files;
  const cle = files.map(f => f.name + f.size + f.lastModified).join("|");
  return montage && montage.cle === cle ? [montage.file] : files;
}
$("#tout").addEventListener("click", async () => {
  const files = fichiersAPartager(photosJointes()), text = $("#apercu").textContent;
  try { navigator.clipboard && navigator.clipboard.writeText(text).catch(() => {}); } catch(e) {}
  try {
    if (IPHONE){
      if (!carte || carte.cle !== cleCarte(text, files)) throw new Error("carte");
      await navigator.share({files: [carte.file]});   // sans « text » : WhatsApp le jette sur iPhone
      $("#rappel").hidden = false;
      $("#rappel").textContent = `✅ Envoyé : ${files.length > 1 ? "les photos" : "la photo"} et le message sont partis ensemble.`;
      return;
    }
    await navigator.share({files, text});
    $("#rappel").hidden = false;
    $("#rappel").textContent = "✅ Envoyé. Si le texte n'apparaît pas sous les photos dans le groupe, colle-le : il est déjà copié.";
  } catch(e) {
    if (e.name === "AbortError") return;
    montrerSecours();
    $("#rappel").hidden = false;
    $("#rappel").textContent = "L'envoi en un clic n'a pas marché sur ce téléphone : utilise les 2 boutons ci-dessus.";
  }
});

function partageFichiers(files){ try { return !!(navigator.canShare && navigator.canShare({files})); } catch(e) { return false; } }
$("#envoyer-photo").addEventListener("click", async () => {
  const files = photosJointes();
  try {
    if (partageFichiers(files)) {
      await navigator.share({files});
      if (photosExigees().length) { verrouMessage(false); $("#wa").textContent = "2. Puis envoyer le message"; }
      if (IPHONE) $("#copier").hidden = false;   // secours si WhatsApp ne s'ouvre pas : copier puis coller
      if (envoi().photosAvant) $("#rappel").textContent = `✅ ${files.length > 1 ? "Photos envoyées" : "Photo envoyée"}. Appuie maintenant sur « 2. Puis envoyer le message » et choisis le même groupe.`;
      return;
    }
  } catch(e) { if (e.name === "AbortError") return; }
  $("#wa").hidden = false;
  if (photosExigees().length){ verrouMessage(false); $("#rappel").textContent = "Ce téléphone ne permet pas l'envoi direct : dans WhatsApp, joindre obligatoirement les photos (feuille de match + présentation extérieure) depuis la galerie, puis le message."; return; }
  $("#rappel").textContent = "Ton téléphone ne permet pas l'envoi direct : dans WhatsApp, joins les photos depuis ta galerie.";
});

