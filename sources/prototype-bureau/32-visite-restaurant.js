/* ---------- Visite restaurant : checklist état du restaurant (Léo seulement, demande 18/12) ---------- */
const VIS = {
  retires: ["Les Parisiennes", "Le Grand Bleu", "Chez Lulu"],   // retirés pour l'instant (28/12), comme CONFIG.restaurantsRetires de l'accueil
  restaurants: ["Les Romantiques","Maison Saint-Honoré","Les Turbines","La Java","Féria Café","Le Marguerite","La Casa di Alfio","Le Soleil d'Or","Café Ribe","Les Parisiennes","L'Apostrophe","Le Grand Bleu","Chez Lulu","Union Square"],
  points: ["Rangement général", "État des toilettes", "État du bar", "État de la cuisine et de la salle", "Éclairage", "Dressage des tables", "Lancement des horaires de service"],
  notes: [["✅", "Bien", "v1"], ["〰️", "Moyen", "v2"], ["❌", "Non", "v3"]]
};
const voitVisite = () => !!session && ((!!session.depuisSiege && !session.comme) || /^l[ée]o\b/i.test(String(profil().nom || "").trim()));   // Léo + accès siège (Léo 18/12)
const quiVisite = () => session.depuisSiege ? "Groupe JBG" : session.nom;
let visiteDepuis = "";   // "visites" : ouverte depuis la liste ; "siege" : ouverte directement depuis l'accueil siège
const cleVis = () => "flash-jbg-proto-visites";
function visites(){ try { return JSON.parse(localStorage.getItem(cleVis())) || []; } catch(e) { return []; } }
function aujourdhuiParis(){ return new Date().toLocaleDateString("en-CA", {timeZone: "Europe/Paris"}); }
const dateCourte = d => d.slice(8, 10) + "/" + d.slice(5, 7);
const dateLongue = d => new Date(d + "T12:00").toLocaleDateString("fr-FR", {weekday: "long", day: "numeric", month: "long", year: "numeric"});
const visiteComplete = v => !!v.restaurant && VIS.points.every((_, i) => v.notes[i]);
function texteVisite(v){
  return `Checklist état du restaurant ${v.restaurant} le ${dateCourte(v.date)}\n\n` +
    VIS.points.map((p, i) => `- ${p} : ${v.notes[i] || ""}${(v.com[i] || "").trim() ? " (" + v.com[i].trim() + ")" : ""}`).join("\n") +
    ((v.general || "").trim() ? `\n\nRemarques : ${v.general.trim()}` : "");
}
let visite = null;
function ecranVisite(){
  ecran = "visite"; barre(false); afficherStatut("");
  if (!visite) visite = {id: Date.now().toString(36), restaurant: "", date: aujourdhuiParis(), notes: {}, com: {}, general: "", par: session.depuisSiege ? "Siège" : session.nom};
  const v = visite, enreg = visites().some(x => x.id === v.id);
  enTete("🔍 Visite restaurant", quiVisite(), "Checklist état du restaurant", visiteDepuis === "visites" ? "← Visites" : visiteDepuis === "siege" ? "← Accueil" : "← Bureau");
  const histo = visites().filter(x => x.id !== v.id).slice(0, 20);
  app.innerHTML = `<section class="card"><h2>📍 Visite</h2>
      <div class="f"><label class="l" for="v-resto">Restaurant <span class="req">*</span></label>
        <select id="v-resto"><option value="">Choisir le restaurant…</option>${VIS.restaurants.filter(r => !VIS.retires.includes(r)).map(r => `<option ${v.restaurant === r ? "selected" : ""}>${esc(r)}</option>`).join("")}</select></div>
      <div class="f"><label class="l">Date</label><div class="intro" id="v-date" style="margin:0;font-weight:600;color:var(--ink)">📅 ${esc(dateLongue(v.date))}</div></div></section>
    <section class="card"><h2>✅ État du restaurant <span class="etat" id="v-cpt"></span></h2>
      ${VIS.points.map((p, i) => `<div class="f obj"><label class="l">${esc(p)} <span class="req">*</span></label>
        <div class="seg" data-vi="${i}">${VIS.notes.map(([e, lib, cl]) => `<button type="button" data-n="${e}" data-cl="${cl}" class="${v.notes[i] === e ? "on " + cl : ""}">${e} ${lib}</button>`).join("")}</div>
        <input type="text" data-vc="${i}" placeholder="Commentaire (facultatif)" value="${esc(v.com[i] || "")}"></div>`).join("")}</section>
    <section class="card"><h2>📝 Remarques</h2><textarea id="v-gen" placeholder="Points à corriger, à revoir au prochain passage… (facultatif)">${esc(v.general)}</textarea></section>
    <section class="card"><button type="button" class="btn" id="v-ok">Enregistrer la checklist</button><p class="intro" id="v-reste" style="margin:8px 0 0;text-align:center"></p>
      <div id="v-actions" ${enreg ? "" : "hidden"} style="display:grid;gap:8px;margin-top:10px"><button type="button" class="btn vert" id="v-wa">📤 Envoyer sur WhatsApp</button><button type="button" class="btn sec" id="v-copier">📋 Copier le message</button><button type="button" class="btn sec" id="v-nouvelle">➕ Nouvelle visite</button></div></section>
    ${histo.length ? `<section class="card"><h2>🗂️ Visites précédentes <span class="etat">${visites().length - (enreg ? 1 : 0)}</span></h2><div class="tuiles">${histo.map(x => {
      const n = VIS.notes.map(([e]) => VIS.points.filter((_, i) => x.notes[i] === e).length);
      return `<button type="button" class="tuile" data-vh="${esc(x.id)}"><span><b>${esc(x.restaurant)}</b><small>${esc(dateLongue(x.date))}</small></span><span class="etat ${n[2] ? "" : n[1] ? "en" : "ok"}">✅ ${n[0]} · 〰️ ${n[1]} · ❌ ${n[2]}</span></button>`; }).join("")}</div></section>` : ""}
    <p class="intro" style="text-align:center">📱 Prototype : les checklists sont gardées sur ce téléphone.</p>`;
  const maj = () => { const n = VIS.points.filter((_, i) => v.notes[i]).length, ok = visiteComplete(v);
    $("#v-cpt").textContent = `${n} / ${VIS.points.length}`; $("#v-cpt").className = "etat " + (n === VIS.points.length ? "ok" : "en");
    $("#v-ok").disabled = !ok; $("#v-reste").textContent = ok ? "" : !v.restaurant ? "Choisis le restaurant" : `Encore ${VIS.points.length - n} point(s) à remplir`; };
  const modifie = () => { $("#v-actions").hidden = true; maj(); };
  $("#v-resto").addEventListener("change", e => { v.restaurant = e.target.value; modifie(); });
  $("#v-gen").addEventListener("input", e => { v.general = e.target.value; modifie(); });
  app.querySelectorAll("[data-vc]").forEach(el => el.addEventListener("input", () => { v.com[el.dataset.vc] = el.value; modifie(); }));
  app.querySelectorAll(".seg[data-vi] button").forEach(b => b.addEventListener("click", () => {
    v.notes[b.parentNode.dataset.vi] = b.dataset.n;
    b.parentNode.querySelectorAll("button").forEach(x => x.className = ""); b.className = "on " + b.dataset.cl; modifie(); }));
  $("#v-ok").addEventListener("click", () => {
    if (!visiteComplete(v)) return;
    v.fait = new Date().toISOString();
    const l = visites().filter(x => x.id !== v.id); l.unshift(JSON.parse(JSON.stringify(v)));
    l.sort((a, b) => (b.date + b.fait).localeCompare(a.date + a.fait));
    try { localStorage.setItem(cleVis(), JSON.stringify(l)); } catch(e) {}
    $("#v-actions").hidden = false; $("#v-reste").textContent = "✅ Checklist enregistrée.";
  });
  $("#v-wa").addEventListener("click", () => window.open("https://wa.me/?text=" + encodeURIComponent(texteVisite(v)), "_blank"));
  $("#v-copier").addEventListener("click", async () => { try { await navigator.clipboard.writeText(texteVisite(v)); $("#v-reste").textContent = "📋 Message copié."; } catch(e) { $("#v-reste").textContent = "Copie impossible sur cet appareil."; } });
  $("#v-nouvelle").addEventListener("click", () => { visite = null; ecranVisite(); });
  app.querySelectorAll("[data-vh]").forEach(b => b.addEventListener("click", () => { const x = visites().find(y => y.id === b.dataset.vh); if (x){ visite = JSON.parse(JSON.stringify(x)); ecranVisite(); } }));
  maj(); if (enreg) $("#v-reste").textContent = "✅ Checklist enregistrée."; scrollTo(0, 0);
}

/* Historique des visites (dossier Historique du siège) */
function ecranVisites(){
  ecran = "visites"; barre(false); afficherStatut(""); visite = null; visiteDepuis = "";
  enTete("🔍 Visites restaurant", quiVisite(), "Checklists enregistrées", session.depuisSiege ? "← Historique" : "← Bureau");
  const l = visites();
  app.innerHTML = `<section class="card"><h2>🗂️ Visites <span class="etat">${l.length}</span></h2>${l.length ? `<div class="tuiles">${l.map(x => {
      const n = VIS.notes.map(([e]) => VIS.points.filter((_, i) => x.notes[i] === e).length);
      return `<button type="button" class="tuile" data-vh="${esc(x.id)}"><span><b>${esc(x.restaurant)}</b><small>${esc(dateLongue(x.date))}</small></span><span class="etat ${n[2] ? "" : n[1] ? "en" : "ok"}">✅ ${n[0]} · 〰️ ${n[1]} · ❌ ${n[2]}</span></button>`; }).join("")}</div>` : `<p class="intro" style="margin:0">Aucune visite enregistrée pour l'instant.</p>`}</section>
    <section class="card"><button type="button" class="btn" id="v-nouv">➕ Nouvelle visite</button></section>
    <p class="intro" style="text-align:center">📱 Prototype : les checklists sont gardées sur ce téléphone.</p>`;
  app.querySelectorAll("[data-vh]").forEach(b => b.addEventListener("click", () => { const x = visites().find(y => y.id === b.dataset.vh); if (x){ visite = JSON.parse(JSON.stringify(x)); visiteDepuis = "visites"; ecranVisite(); } }));
  $("#v-nouv").addEventListener("click", () => { visite = null; visiteDepuis = "visites"; ecranVisite(); });
  scrollTo(0, 0);
}

