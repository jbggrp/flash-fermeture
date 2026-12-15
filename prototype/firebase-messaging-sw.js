/* Service worker des notifications (Firebase Cloud Messaging) – prototype JBG Groupe, 15/12/2026.
   Les notifications envoyées par le script Google (titre, texte, lien) sont affichées par le SDK Firebase ;
   un clic ouvre l'appli (ou la page Objectif/Analyse). */
importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js");
firebase.initializeApp({"apiKey": "AIzaSyD5v8RXGIR6EE3Jbo_kwgkzRA-I1FZ3n3c", "authDomain": "jbg-groupe.firebaseapp.com", "projectId": "jbg-groupe", "storageBucket": "jbg-groupe.firebasestorage.app", "messagingSenderId": "893659947205", "appId": "1:893659947205:web:31bcea0b6d74a29df8d0ac"});
firebase.messaging();
// Notifications affichées par l'appli elle-même (quand elle est ouverte) : clic → lien
self.addEventListener("notificationclick", e => {
  const lien = e.notification.data && e.notification.data.lien;
  if (!lien) return;   // les notifications Firebase gèrent leur lien elles-mêmes
  e.notification.close();
  e.waitUntil(clients.matchAll({type: "window", includeUncontrolled: true}).then(l => {
    const w = l.find(c => c.url.startsWith(self.registration.scope));
    return w ? w.focus().then(c => c.navigate(lien)) : clients.openWindow(lien);
  }));
});
