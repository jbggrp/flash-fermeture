/* ---------- Notifications (15/12/2026) : Firebase Cloud Messaging ----------
   Le téléphone s'abonne avec le code du restaurant (script urlRecaps) ; le script envoie une notification
   au siège à chaque nouvelle fiche, et au restaurant concerné : tout de suite pour un point hebdo, à la publication par le siège pour un objectif ou une analyse (Léo 30/12). Pas de notification pour les mises à jour de l'appli.
   Le SDK Firebase n'est chargé qu'au clic sur « Activer » : l'accueil reste instantané. */
const KEY_NOTIF = "flash-jbg-proto-notif";
const notifEtat = () => { try { const x = JSON.parse(localStorage.getItem(KEY_NOTIF)); return x && session && x.c === session.c ? x : null; } catch(e) { return null; } };
const notifPossible = () => !!(CONFIG.notif && "serviceWorker" in navigator && "Notification" in window && "PushManager" in window);
const iosHorsEcran = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.standalone || matchMedia("(display-mode: standalone)").matches);
function blocNotif(){
  if (!CONFIG.notif || vueComme || vueQui) return "";
  if (iosHorsEcran()) return `<div class="notif-bloc"><b>🔔 Notifications</b><small>Sur iPhone : touche Partager <span style="font-size:16px">⬆️</span> puis « Sur l'écran d'accueil », et ouvre l'appli depuis l'écran d'accueil pour pouvoir les activer.</small></div>`;
  if (!notifPossible()) return "";
  if (notifEtat() && Notification.permission === "granted") return `<div class="notif-bloc ok"><b>🔔 Notifications activées</b><small>Tu es prévenu des nouvelles fiches.</small><button type="button" id="notif-test">Tester</button></div>`;
  if (Notification.permission === "denied") return `<div class="notif-bloc"><b>🔕 Notifications bloquées</b><small>Autorise-les dans les réglages du navigateur pour ce site, puis reviens ici.</small></div>`;
  return `<div class="notif-bloc"><b>🔔 Être prévenu</b><small>Nouvelles fiches objectifs, points hebdo et analyses.</small><button type="button" id="notif-on">Activer</button></div>`;
}
function brancherNotif(){
  if ($("#notif-on")) $("#notif-on").addEventListener("click", activerNotif);
  if ($("#notif-test")) $("#notif-test").addEventListener("click", testerNotif);
}
let fbPret = null;
function chargerFirebase(){
  if (fbPret) return fbPret;
  const v = "10.13.2", js = n => new Promise((ok, ko) => { const sc = document.createElement("script"); sc.src = `https://www.gstatic.com/firebasejs/${v}/${n}.js`; sc.onload = ok; sc.onerror = ko; document.head.appendChild(sc); });
  fbPret = js("firebase-app-compat").then(() => js("firebase-messaging-compat")).then(() => {
    if (!firebase.apps.length) firebase.initializeApp(CONFIG.notif.firebase);
    const m = firebase.messaging();
    m.onMessage(x => {   // appli ouverte : on affiche quand même la notification
      const n = (x && x.notification) || {};
      navigator.serviceWorker.ready.then(reg => reg.showNotification(n.title || "JBG Groupe", {body: n.body || "", icon: "icones/proto-icone-192.png", data: {lien: (x.fcmOptions && x.fcmOptions.link) || location.href}}));
    });
    return m;
  });
  fbPret.catch(() => { fbPret = null; });
  return fbPret;
}
async function jetonNotif(){
  const reg = await navigator.serviceWorker.register("firebase-messaging-sw.js", {scope: "./"});
  await navigator.serviceWorker.ready;
  const m = await chargerFirebase();
  return m.getToken({vapidKey: CONFIG.notif.vapid, serviceWorkerRegistration: reg});
}
async function activerNotif(){
  const b = $("#notif-on"); b.disabled = true; b.textContent = "⏳";
  try {
    if (await Notification.requestPermission() !== "granted") { accueil(); return; }
    const jeton = await jetonNotif();
    const appareil = (navigator.userAgentData && navigator.userAgentData.platform) || (navigator.userAgent.match(/iPhone|iPad|Android|Windows|Mac/) || ["?"])[0];
    const r = await fetch(`${CONFIG.urlRecaps}?code=${encodeURIComponent(session.c)}&abonner=${encodeURIComponent(jeton)}&appareil=${encodeURIComponent(appareil)}`).then(x => x.json());
    if (!r.ok) throw new Error(r.erreur || "refus");
    try { localStorage.setItem(KEY_NOTIF, JSON.stringify({c: session.c, jeton})); } catch(e) {}
    accueil();
  } catch(e) { b.disabled = false; b.textContent = "Réessayer"; console.warn("notif", e); }
}
async function testerNotif(){
  const b = $("#notif-test"), x = notifEtat(); b.disabled = true; b.textContent = "⏳";
  try {
    const r = await fetch(`${CONFIG.urlRecaps}?code=${encodeURIComponent(session.c)}&test=${encodeURIComponent(x.jeton)}`).then(y => y.json());
    b.textContent = r.ok ? "Envoyée ✓" : "Échec";
    if (!r.ok && r.erreur === "pas abonné") { localStorage.removeItem(KEY_NOTIF); accueil(); }
  } catch(e) { b.textContent = "Échec"; }
  setTimeout(() => { if (b.isConnected){ b.disabled = false; b.textContent = "Tester"; } }, 4000);
}
// Jeton renouvelé par Firebase : on le renvoie en silence au script (une fois par jour au plus)
function rafraichirJetonNotif(){
  const x = notifEtat(); if (!x || !notifPossible() || Notification.permission !== "granted") return;
  const k = KEY_NOTIF + "-jour", j = new Date().toDateString(); try { if (localStorage.getItem(k) === j) return; localStorage.setItem(k, j); } catch(e) {}
  setTimeout(() => jetonNotif().then(t => {
    if (t !== x.jeton) try { localStorage.setItem(KEY_NOTIF, JSON.stringify({c: session.c, jeton: t})); } catch(e) {}
    return fetch(`${CONFIG.urlRecaps}?code=${encodeURIComponent(session.c)}&abonner=${encodeURIComponent(t)}`);
  }).catch(() => {}), 3000);
}

