/* ---------- Administratif (15/12/2026) : dossiers Fiches de poste, Affichages, Contrôle… Contenu dans CONFIG.pages, rien à charger : ouverture immédiate ---------- */
let ficheOuverte = "", controleOuvert = "";
function pageAdministratif(p){
  const resto = restoVu();   // aperçu siège : mêmes règles que le restaurant
  const appliOk = t => CONFIG[t] && (!resto || demandeOuverte(t, resto));
  app.innerHTML = `${vueComme && !verrouille() ? bandeauApercu(vueComme) : ""}<div class="apps">${p.dossiers.map(k => {
      if (k.startsWith("app:")){ const t = k.slice(4); return appliOk(t) ? `<button type="button" class="appli" data-app="${t}"><span class="ic">${CONFIG[t].emoji}</span><b>${esc(CONFIG[t].titre)}</b></button>` : ""; }
      const d = CONFIG.pages[k]; return d ? `<button type="button" class="appli" data-page="${k}"><span class="ic">${d.emoji}</span><b>${esc(d.titre)}</b>${d.resume ? `<small>${esc(d.resume)}</small>` : ""}</button>` : "";
    }).join("")}</div>`;
  brancherApercu();
  app.querySelectorAll("[data-page]").forEach(b => b.addEventListener("click", () => { ficheOuverte = ""; controleOuvert = ""; recVue = ""; ecranPage(b.dataset.page); }));
  app.querySelectorAll("[data-app]").forEach(b => b.addEventListener("click", () => ouvrir(b.dataset.app)));
  scrollTo(0,0);
}
function pagePostes(p){
  const f = p.fiches.find(x => x.id === ficheOuverte);
  const emoR = {Salle: "🍷", Bar: "🍸", Accueil: "🛎️", Cuisine: "🔥"}, nbT = x => x.blocs.reduce((n, b) => n + b.l.length, 0);
  if (!f){
    const rayons = [...new Set(p.fiches.map(x => x.rayon))];
    app.innerHTML = `<section class="card"><p class="aide" style="margin:0">Chaque fiche donne les tâches du poste. Passage au poste suivant validé à partir de 70 % de tâches « acquis » ou « presque acquis » (entretien, avenant, période probatoire d'un mois).</p></section>`
      + rayons.map(r => `<section class="card"><h2>${emoR[r] || "📋"} ${esc(r)}</h2><div class="envois">
      ${p.fiches.filter(x => x.rayon === r).map(x => `<button type="button" class="envoi" data-fiche="${x.id}"><span class="e">${x.emoji}</span>
        <span><b>${esc(x.titre)}</b><small>${x.vide ? "Fiche à compléter" : esc(nbT(x) + " tâches" + (x.socle ? " en plus du poste précédent" : ""))}</small></span></button>`).join("")}</div></section>`).join("");
    app.querySelectorAll("[data-fiche]").forEach(b => b.addEventListener("click", () => { ficheOuverte = b.dataset.fiche; ecranPage("postes"); }));
    return scrollTo(0,0);
  }
  enTete("📋 Fiche de poste", f.titre, f.rayon, "← Fiches de poste");
  if (f.vide){ app.innerHTML = `<section class="card"><h2>${esc(f.emoji + " " + f.titre)}</h2><div class="statut">🚧 Fiche en cours de rédaction.</div></section>`; return scrollTo(0,0); }
  const bloc = b => `<section class="card"><h2>${esc(b.t)}${b.o ? ` <span class="ad-oblig">obligatoire</span>` : ""}</h2><ul class="ad-liste">${b.l.map(x => `<li>${esc(x)}</li>`).join("")}</ul>${b.note ? `<p class="note" style="margin:12px 0 0">⚠️ ${esc(b.note)}</p>` : ""}</section>`;
  app.innerHTML = `<section class="card"><h2>${esc(f.emoji + " " + f.titre)}</h2>
      ${(f.infos || []).map(([k, val]) => `<p class="ad-info"><span>${esc(k)}</span>${esc(val)}</p>`).join("")}
      ${f.piliers ? `<p class="aide" style="margin:10px 0 6px">Les 5 piliers</p><div class="ad-piliers">${f.piliers.map(x => `<span>${esc(x)}</span>`).join("")}</div>` : ""}
      ${f.socle ? `<p class="aide" style="margin:12px 0 0">ℹ️ ${esc(f.socle)}</p>` : ""}</section>
    ${f.blocs.map(bloc).join("")}
`;
  scrollTo(0,0);
}
/* Case « Envoyer un message » (Léo 23/12/2026) : prévient l'associé du restaurant qu'un contrôle est en cours. WhatsApp s'ouvre sur sa conversation,
   message déjà écrit. Dépôt public : ni nom ni numéro ici, ils viennent du script (action contactsControle, selon le code). Pas de contact = pas de case. */
let contactsControle = null;
function messageControle(resto, c){
  const h = new Intl.DateTimeFormat("fr-FR", {timeZone:"Europe/Paris", hour:"2-digit", minute:"2-digit"}).format(new Date()).replace(":", "h");
  return `🚨 *Contrôle en cours*\nRestaurant : ${resto}\n${c ? `Contrôle : ${c.t}\n` : ""}Heure : ${h}\nMerci de rappeler le restaurant dès que possible.`;
}
async function chargerContactsControle(){
  const c = session.c, r = await fetch(CONFIG.urlContacts, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body: JSON.stringify({action:"contactsControle", code: c})}).then(x => x.json());
  if (!r.ok || !r.contacts) throw new Error(r.erreur || "refus");
  if (!session || session.c !== c) throw new Error("code");
  contactsControle = r.contacts; garderListe("contacts-controle", contactsControle);
}
function montrerMessageControle(resto, c){   // affiche tout de suite avec la copie de l'appareil, puis relit le script
  const place = $("#place-msg-controle"); if (!place || !resto || !CONFIG.urlContacts) return;
  const dessiner = () => {
    const tel = ((contactsControle || lireListe("contacts-controle") || {})[resto] || "").replace(/\D/g, "");
    place.innerHTML = !tel ? "" : `<section class="card"><h2>🚨 Contrôle en cours ?</h2><p class="aide" style="margin:-6px 0 12px">Prévenez l'associé qui s'occupe du restaurant. WhatsApp s'ouvre sur sa conversation, message déjà écrit : il reste à appuyer sur envoyer.</p>
      <button type="button" class="btn wa" id="msg-controle">Envoyer un message</button></section>`;
    if (tel) $("#msg-controle").addEventListener("click", () => { const t = encodeURIComponent(messageControle(resto, c));
      if (IPHONE || ANDROID) location.href = `whatsapp://send?phone=${tel}&text=${t}`; else window.open(`https://wa.me/${tel}?text=${t}`, "_blank", "noopener"); });
  };
  dessiner();
  chargerContactsControle().then(() => { if (place.isConnected) dessiner(); }).catch(() => {});
}
/* Contrôle (Léo 23/12/2026) : liste des 6 contrôles → fiche. Paris pour tous les restaurants, Reims pour L'Apostrophe ; siège sans restaurant choisi = les deux. */
function pageControle(p){
  const c = p.controles.find(x => x.id === controleOuvert), seul = mesRestos().length === 1 ? mesRestos()[0].nom : "", resto = restoVu() || seul /* accès personnel d'un seul restaurant (Léo 23/12) : comme le restaurant, bouton compris */, zoneDe = r => p.zones[r] || "paris";
  const zones = [...new Set(resto ? [zoneDe(resto)] : mesRestos().map(r => zoneDe(r.nom)))];
  if (!c){
    app.innerHTML = `<section class="card"><p class="aide" style="margin:0 0 12px">Ce que chaque organisme peut demander lors d'un contrôle. Chaque restaurant est différent : ce qui ne vous concerne pas ne sera pas demandé.</p><div class="envois">
      ${p.controles.map(x => `<button type="button" class="envoi" data-controle="${x.id}"><span class="e">${x.e}</span><span><b>${esc(x.t)}</b><small>${esc(x.resume)}</small></span></button>`).join("")}</div></section><div id="place-msg-controle"></div>`;
    montrerMessageControle(resto);
    app.querySelectorAll("[data-controle]").forEach(b => b.addEventListener("click", () => { controleOuvert = b.dataset.controle; ecranPage("controle"); }));
    return scrollTo(0,0);
  }
  enTete("🔎 Contrôle", c.t, resto || "Groupe JBG", "← Contrôle");
  const liste = (titre, l) => l.length ? `<p class="aide" style="margin:10px 0 4px">${titre}</p><ul class="ad-liste">${l.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
  const lieu = z => zones.length > 1 ? " · " + p.nomsZones[z] : "";
  app.innerHTML = `<section class="card"><h2>${esc(c.e + " " + c.t)}</h2>
      ${zones.map(z => `<p class="ad-info"><span>${esc("Qui contrôle" + lieu(z))}</span>${esc(c.qui[z])}</p>`).join("")}
      <p class="ad-info"><span>Quand</span>${esc(c.quand)}</p>${c.note ? `<p class="aide" style="margin:12px 0 0">ℹ️ ${esc(c.note)}</p>` : ""}</section>
    ${c.rubriques.map(r => `<section class="card"><h2>${esc(r.e + " " + r.t)}</h2>${liste("📄 Documents à présenter", r.d)}${liste("👀 Regardé sur place", r.v)}</section>`).join("")}
    ${c.local ? zones.map(z => `<section class="card"><h2>${esc("📍 Propre à " + p.nomsZones[z])}</h2>${liste("📄 Documents à présenter", c.local[z])}</section>`).join("") : ""}
    <div id="place-msg-controle"></div>`;
  montrerMessageControle(resto, c);
  scrollTo(0,0);
}

