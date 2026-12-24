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
/* Android (et iPhone, photos seules) : dans un groupe WhatsApp, plusieurs photos + texte arrivent en photos séparées, chacune avec le message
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
/* iPhone (Let's start, Avant midi) : un seul bouton. Il partage les photos (groupées en une image), puis ouvre WhatsApp
   avec le message. Si iPhone n'ouvre pas WhatsApp tout seul, le même bouton devient « Envoyer le message ». */
let photosParties = false;
const ouvrirMessage = () => { location.href = "whatsapp://send?text=" + encodeURIComponent($("#apercu").textContent); };
async function envoyerEnchaine(files){
  if (photosParties) return ouvrirMessage();
  await navigator.share({files});
  photosParties = true;
  $("#tout").textContent = "Envoyer le message";
  $("#copier").hidden = false;
  $("#rappel").hidden = false;
  $("#rappel").textContent = `✅ ${photosJointes().length > 1 ? "Photos envoyées" : "Photo envoyée"}. WhatsApp s'ouvre avec le message : choisis le même groupe. S'il ne s'ouvre pas, appuie sur « Envoyer le message ».`;
  setTimeout(ouvrirMessage, 400);   // laisse le menu de partage se fermer
}
function fichiersAPartager(files){
  if (!(ANDROID || IPHONE) || files.length < 2) return files;
  const cle = files.map(f => f.name + f.size + f.lastModified).join("|");
  return montage && montage.cle === cle ? [montage.file] : files;
}
$("#tout").addEventListener("click", async () => {
  const files = fichiersAPartager(photosJointes()), text = $("#apercu").textContent;
  try { navigator.clipboard && navigator.clipboard.writeText(text).catch(() => {}); } catch(e) {}
  try {
    if (IPHONE) return await envoyerEnchaine(files);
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

