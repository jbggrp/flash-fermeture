/* ---------- Fiches techniques recettes (17/12/2026, demande Léo) : créer une fiche (photo de dressage, ingrédients et grammages,
   étapes, dressage, allergènes) et consulter celles déjà créées. Une assiette identique d'un service à l'autre.
   Prototype : fiches gardées sur l'appareil (IndexedDB) ; si Léo valide, elles iront dans un fichier Drive partagé. ---------- */
const RC_DB = "flash-jbg-recettes";
const RC_CATS = [["Entrée","🥗"], ["Plat","🍽️"], ["Dessert","🍰"], ["Accompagnement","🥔"], ["Sauce / base","🥣"], ["Boisson / cocktail","🍹"]];
const RC_UNITES = ["g", "kg", "cl", "l", "pièce", "c. à s.", "c. à c.", "pincée"];
const RC_ALLERGENES = ["Gluten", "Crustacés", "Œufs", "Poissons", "Arachides", "Soja", "Lait", "Fruits à coque", "Céleri", "Moutarde", "Sésame", "Sulfites", "Lupin", "Mollusques"];
const RC_TOUS = "Tous les restaurants";
let recVue = "", restoRec = "", chercheRec = "", portionsRec = 0, brouRec = null, recettesCache = null;
function rcBase(){ return new Promise((ok, ko) => { const q = indexedDB.open(RC_DB, 1); q.onupgradeneeded = () => q.result.createObjectStore("r", {keyPath: "id"}); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); }); }
async function rcTout(){ const db = await rcBase(); return new Promise(ok => { const q = db.transaction("r").objectStore("r").getAll(); q.onsuccess = () => ok(q.result || []); q.onerror = () => ok([]); }); }
async function rcEcrire(f){ const db = await rcBase(); return new Promise((ok, ko) => { const t = db.transaction("r", "readwrite"); t.objectStore("r").put(f); t.oncomplete = () => ok(); t.onerror = () => ko(t.error); }); }
async function rcSuppr(id){ const db = await rcBase(); return new Promise(ok => { const t = db.transaction("r", "readwrite"); t.objectStore("r").delete(id); t.oncomplete = () => ok(); t.onerror = () => ok(); }); }
const rcUrls = new Map();
function rcImg(f){ if (!f.photo) return ""; let u = rcUrls.get(f.id + f.modifie); if (!u){ u = URL.createObjectURL(f.photo); rcUrls.set(f.id + f.modifie, u); } return u; }
const rcEmoji = c => (RC_CATS.find(x => x[0] === c) || [, "🍴"])[1];
const rcFixe = () => restoVu();
const rcModifiable = f => !rcFixe() || f.resto === rcFixe();   /* un restaurant modifie ses fiches ; les fiches communes, seulement le siège */
function rcQte(q, k){ const n = parseFloat(String(q).replace(",", ".")); if (!isFinite(n)) return esc(q); const r = Math.round(n * k * 100) / 100; return String(r).replace(".", ","); }
function rcUnite(q, u, k){ const n = parseFloat(String(q).replace(",", ".")) * k; return u === "pièce" && n > 1 ? "pièces" : u; }
function rcDate(iso){ return iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) : ""; }

async function pageRecettes(p){
  if (!recettesCache) { app.innerHTML = `<div class="statut">Chargement des fiches…</div>`; try { recettesCache = await rcTout(); } catch(e) { recettesCache = []; } }
  if (pageOuverte !== "recettes" || ecran !== "page") return;
  if (recVue === "new" || recVue.startsWith("edit:")) return rcFormulaire(p);
  const f = recVue && recettesCache.find(x => x.id === recVue);
  if (f) return rcFiche(p, f);
  recVue = ""; rcListe(p);
}
function rcListe(p){
  const fixe = rcFixe(), restos = mesRestos().map(r => r.nom);
  const resto = fixe || (restos.includes(restoRec) ? restoRec : "");
  if (resto) document.documentElement.style.setProperty("--c", couleur(resto));
  const choix = fixe ? "" : `<section class="card"><h2>🏪 Restaurant</h2><select id="rc-resto" class="af-select"><option value="">Tous les restaurants</option>${restos.map(r => `<option${r === resto ? " selected" : ""}>${esc(r)}</option>`).join("")}</select></section>`;
  const mot = chercheRec.trim().toLowerCase();
  const liste = recettesCache.filter(f => (!resto || f.resto === resto || f.resto === RC_TOUS) && (!mot || (f.nom + " " + f.ingr.map(i => i.n).join(" ")).toLowerCase().includes(mot)))
    .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  const cats = RC_CATS.map(c => c[0]).filter(c => liste.some(f => f.cat === c));
  app.innerHTML = `${vueComme && !verrouille() ? bandeauApercu(vueComme) : ""}${choix}
    <button type="button" class="btn" id="rc-nouvelle" style="margin-bottom:12px">➕ Créer une fiche technique</button>
    ${recettesCache.length ? `<div class="rc-outils"><input type="text" id="rc-cherche" placeholder="🔍 Chercher un plat ou un ingrédient" value="${esc(chercheRec)}"></div>` : ""}
    ${cats.map(c => `<section class="card"><h2>${rcEmoji(c)} ${esc(c)}<span class="cpt">${liste.filter(f => f.cat === c).length}</span></h2><div class="rc-liste">${liste.filter(f => f.cat === c).map(f =>
      `<button type="button" class="rc-item" data-rc="${esc(f.id)}">${f.photo ? `<img src="${rcImg(f)}" alt="">` : `<span class="rc-vide">${rcEmoji(f.cat)}</span>`}<span><b>${esc(f.nom)}</b><small>${esc(f.ingr.length + " ingrédient" + (f.ingr.length > 1 ? "s" : ""))} · ${esc(f.portions + " portion" + (f.portions > 1 ? "s" : ""))}${!resto || f.resto === RC_TOUS ? " · " + esc(f.resto === RC_TOUS ? "Commune à tous" : f.resto) : ""}</small></span></button>`).join("")}</div></section>`).join("")
      || `<div class="statut">${mot ? "Aucune fiche ne correspond à la recherche." : "Aucune fiche technique pour l'instant. Créez la première avec le bouton ci-dessus."}</div>`}
    <p class="aide" style="text-align:center;margin:4px 0 20px">Prototype : les fiches sont gardées sur cet appareil.</p>`;
  brancherApercu();
  const s = $("#rc-resto"); if (s) s.addEventListener("change", () => { restoRec = s.value; rcListe(p); });
  const c = $("#rc-cherche"); if (c) c.addEventListener("input", () => { chercheRec = c.value; const pos = c.selectionStart; rcListe(p); const n = $("#rc-cherche"); n.focus(); n.setSelectionRange(pos, pos); });
  $("#rc-nouvelle").addEventListener("click", () => { brouRec = null; recVue = "new"; pageRecettes(p); scrollTo(0, 0); });
  app.querySelectorAll("[data-rc]").forEach(b => b.addEventListener("click", () => { recVue = b.dataset.rc; portionsRec = 0; pageRecettes(p); scrollTo(0, 0); }));
}
function rcFiche(p, f){
  document.documentElement.style.setProperty("--c", couleur(f.resto === RC_TOUS ? rcFixe() : f.resto));
  const n = portionsRec || f.portions, k = n / f.portions;
  app.innerHTML = `<section class="card">${f.photo ? `<div class="rc-photo"><img src="${rcImg(f)}" alt="Dressage : ${esc(f.nom)}"></div>` : ""}
      <h2 style="font-size:22px;margin-bottom:8px">${rcEmoji(f.cat)} ${esc(f.nom)}</h2>
      <div class="rc-badges"><span>${esc(f.cat)}</span><span>🏪 ${esc(f.resto === RC_TOUS ? "Commune à tous les restaurants" : f.resto)}</span>${f.assiette ? `<span>🍽️ ${esc(f.assiette)}</span>` : ""}${f.temps ? `<span>⏱️ ${esc(f.temps)}</span>` : ""}</div>
      <p class="aide" style="margin:0">Créée le ${rcDate(f.cree)}${f.modifie && f.modifie.slice(0, 10) !== f.cree.slice(0, 10) ? " · modifiée le " + rcDate(f.modifie) : ""}</p></section>
    <section class="card"><h2>⚖️ Ingrédients et grammages</h2>
      <div class="rc-portions"><span>Pour ${n} portion${n > 1 ? "s" : ""}</span><button type="button" data-p="-1" aria-label="Une portion de moins">−</button><button type="button" data-p="1" aria-label="Une portion de plus">+</button></div>
      ${n !== f.portions ? `<p class="aide" style="margin:-6px 0 8px">Quantités recalculées (fiche faite pour ${f.portions} portion${f.portions > 1 ? "s" : ""}).</p>` : ""}
      <table class="rc-tab">${f.ingr.map(i => `<tr><td>${esc(i.n)}</td><td class="q">${rcQte(i.q, k)} ${esc(rcUnite(i.q, i.u, k))}</td></tr>`).join("")}</table></section>
    ${f.etapes ? `<section class="card"><h2>👨‍🍳 Préparation</h2><p class="rc-texte">${esc(f.etapes)}</p></section>` : ""}
    ${f.dressage ? `<section class="card"><h2>🎨 Dressage</h2><p class="rc-texte">${esc(f.dressage)}</p></section>` : ""}
    <section class="card"><h2>⚠️ Allergènes</h2>${f.allergenes.length ? `<div class="rc-all">${f.allergenes.map(a => `<span>${esc(a)}</span>`).join("")}</div>` : `<p class="rc-texte">Aucun des 14 allergènes réglementaires.</p>`}</section>
    <div class="rc-actions">${rcModifiable(f) ? `<button type="button" class="btn" id="rc-modif">✏️ Modifier</button>` : ""}<button type="button" class="btn sec" id="rc-print"${rcModifiable(f) ? "" : ` style="grid-column:1/-1"`}>🖨️ Imprimer</button>
      ${rcModifiable(f) ? `<button type="button" class="btn rc-sup" id="rc-suppr" style="grid-column:1/-1">🗑️ Supprimer la fiche</button>` : ""}</div>`;
  app.querySelectorAll("[data-p]").forEach(b => b.addEventListener("click", () => { portionsRec = Math.max(1, n + +b.dataset.p); const y = scrollY; rcFiche(p, f); scrollTo(0, y); }));
  const m = $("#rc-modif"); if (m) m.addEventListener("click", () => { brouRec = null; recVue = "edit:" + f.id; pageRecettes(p); scrollTo(0, 0); });
  const d = $("#rc-suppr"); if (d) d.addEventListener("click", async () => {
    if (!confirm(`Supprimer la fiche « ${f.nom} » ?`)) return;
    await rcSuppr(f.id); recettesCache = recettesCache.filter(x => x.id !== f.id); recVue = ""; pageRecettes(p); scrollTo(0, 0); });
  $("#rc-print").addEventListener("click", () => rcImprimer(f, n));
}
async function rcImprimer(f, n){
  const w = window.open("", "_blank"); if (!w) return;
  const k = n / f.portions, src = f.photo ? await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f.photo); }) : "";
  w.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Fiche technique – ${esc(f.nom)}</title><style>
    body{font:14px/1.45 system-ui,sans-serif;margin:24px;color:#111}h1{margin:0 0 4px;font-size:26px}.s{color:#555;margin:0 0 14px}
    .g{display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start}img{width:100%;border-radius:8px}h2{font-size:16px;border-bottom:2px solid #111;padding-bottom:3px;margin:16px 0 8px}
    table{width:100%;border-collapse:collapse}td{padding:5px 4px;border-bottom:1px solid #ddd}td.q{text-align:right;font-weight:700;white-space:nowrap}p{white-space:pre-wrap;margin:0}
    @page{size:A4;margin:12mm}</style></head><body>
    <h1>${esc(f.nom)}</h1><p class="s">Fiche technique · ${esc(f.cat)} · ${esc(f.resto === RC_TOUS ? "Tous les restaurants" : f.resto)}${f.assiette ? " · Assiette : " + esc(f.assiette) : ""}${f.temps ? " · " + esc(f.temps) : ""}</p>
    <div class="g"><div>${src ? `<img src="${src}">` : ""}</div><div><h2 style="margin-top:0">Ingrédients – ${n} portion${n > 1 ? "s" : ""}</h2><table>${f.ingr.map(i => `<tr><td>${esc(i.n)}</td><td class="q">${rcQte(i.q, k)} ${esc(rcUnite(i.q, i.u, k))}</td></tr>`).join("")}</table>
    <h2>Allergènes</h2><p>${esc(f.allergenes.join(", ") || "Aucun des 14 allergènes réglementaires")}</p></div></div>
    ${f.etapes ? `<h2>Préparation</h2><p>${esc(f.etapes)}</p>` : ""}${f.dressage ? `<h2>Dressage</h2><p>${esc(f.dressage)}</p>` : ""}
    <script>window.onload=()=>setTimeout(()=>print(),300)<\/script></body></html>`);
  w.document.close();
}
function rcFormulaire(p){
  const ancien = recVue.startsWith("edit:") ? recettesCache.find(x => x.id === recVue.slice(5)) : null;
  if (recVue.startsWith("edit:") && !ancien){ recVue = ""; return pageRecettes(p); }
  const fixe = rcFixe();
  if (!brouRec) brouRec = ancien ? {...ancien, ingr: ancien.ingr.map(i => ({...i})), allergenes: [...ancien.allergenes]}
    : {resto: fixe || restoRec || "", nom: "", cat: "", portions: 1, assiette: "", temps: "", ingr: [{n: "", q: "", u: "g"}], etapes: "", dressage: "", allergenes: [], photo: null};
  const b = brouRec, restos = mesRestos().map(r => r.nom);
  if (b.resto && b.resto !== RC_TOUS) document.documentElement.style.setProperty("--c", couleur(b.resto));
  const photoUrl = b.photo ? (b.photoUrl = b.photoUrl || URL.createObjectURL(b.photo)) : "";
  const ch = (id, label, html, opt) => `<div class="rc-f" id="rcf-${id}"><label class="l" for="rc-${id}">${label} ${opt ? `<span class="opt">(facultatif)</span>` : `<span class="req">*</span>`}</label>${html}<div class="rc-err">À remplir</div></div>`;
  app.innerHTML = `<section class="card"><h2>${ancien ? "✏️ Modifier la fiche" : "➕ Nouvelle fiche technique"}</h2>
      ${fixe ? "" : ch("resto", "Restaurant", `<select id="rc-resto2" data-k="resto"><option value="">Choisir…</option><option${b.resto === RC_TOUS ? " selected" : ""}>${RC_TOUS}</option>${restos.map(r => `<option${r === b.resto ? " selected" : ""}>${esc(r)}</option>`).join("")}</select>`)}
      ${ch("nom", "Nom du plat", `<input type="text" id="rc-nom" data-k="nom" maxlength="80" placeholder="Ex. Tartare de bœuf, frites maison" value="${esc(b.nom)}">`)}
      ${ch("cat", "Catégorie", `<select id="rc-cat" data-k="cat"><option value="">Choisir…</option>${RC_CATS.map(c => `<option${c[0] === b.cat ? " selected" : ""}>${c[0]}</option>`).join("")}</select>`)}
      <div class="grid">${ch("portions", "Nombre de portions", `<input type="number" id="rc-portions" data-k="portions" inputmode="numeric" min="1" step="1" value="${esc(b.portions)}">`)}
      ${ch("temps", "Temps de préparation", `<input type="text" id="rc-temps" data-k="temps" maxlength="30" placeholder="Ex. 15 min" value="${esc(b.temps)}">`, true)}</div>
      ${ch("assiette", "Assiette / contenant", `<input type="text" id="rc-assiette" data-k="assiette" maxlength="60" placeholder="Ex. Assiette plate blanche 27 cm" value="${esc(b.assiette)}">`, true)}</section>
    <section class="card"><h2>📸 Photo de dressage</h2>${ch("photo", "Photo de l'assiette terminée", `<div class="photo${photoUrl ? " a" : ""}">${photoUrl ? `<img src="${photoUrl}" alt="">` : ""}<span>${photoUrl ? "✓ Photo prise · reprendre" : "📸 Prendre ou choisir la photo"}</span><input type="file" accept="image/*" id="rc-photo" aria-label="Photo de dressage"></div>`)}
      <p class="aide" style="margin:0">La référence que l'équipe doit reproduire à chaque service.</p></section>
    <section class="card"><h2>⚖️ Ingrédients et grammages</h2><div class="rc-f" id="rcf-ingr"><span class="l">Pour le nombre de portions indiqué <span class="req">*</span></span>
      ${b.ingr.map((i, n) => `<div class="rc-ing" data-i="${n}"><input type="text" data-ik="n" placeholder="Ingrédient" value="${esc(i.n)}" aria-label="Ingrédient ${n + 1}"><input type="text" data-ik="q" inputmode="decimal" placeholder="Qté" value="${esc(i.q)}" aria-label="Quantité ${n + 1}"><select data-ik="u" aria-label="Unité ${n + 1}">${RC_UNITES.map(u => `<option${u === i.u ? " selected" : ""}>${u}</option>`).join("")}</select><button type="button" class="x" data-rm="${n}" aria-label="Retirer la ligne">✕</button></div>`).join("")}
      <div class="rc-err">Au moins un ingrédient avec sa quantité</div></div>
      <button type="button" class="lien" id="rc-ajout" style="background:var(--champ);box-shadow:none">➕ Ajouter un ingrédient</button></section>
    <section class="card"><h2>👨‍🍳 Préparation et dressage</h2>
      ${ch("etapes", "Étapes de préparation", `<textarea id="rc-etapes" data-k="etapes" maxlength="3000" placeholder="1. …&#10;2. …">${esc(b.etapes)}</textarea>`, true)}
      ${ch("dressage", "Consignes de dressage", `<textarea id="rc-dressage" data-k="dressage" maxlength="1500" placeholder="Ex. Tartare au centre en cercle de 10 cm, frites à gauche, salade à droite…">${esc(b.dressage)}</textarea>`, true)}</section>
    <section class="card"><h2>⚠️ Allergènes</h2><p class="aide" style="margin:-6px 0 10px">Cochez ceux présents dans le plat (14 allergènes réglementaires).</p>
      <div class="rc-allf puces">${RC_ALLERGENES.map(a => `<label class="puce"><input type="checkbox" data-all="${esc(a)}"${b.allergenes.includes(a) ? " checked" : ""}>${esc(a)}</label>`).join("")}</div></section>
    <div class="rc-actions"><button type="button" class="btn sec" id="rc-annuler">Annuler</button><button type="button" class="btn" id="rc-ok">💾 Enregistrer</button></div>`;
  const lire = () => {
    app.querySelectorAll("[data-k]").forEach(el => { b[el.dataset.k] = el.dataset.k === "portions" ? el.value : el.value; });
    app.querySelectorAll(".rc-ing").forEach(r => { const i = b.ingr[+r.dataset.i]; r.querySelectorAll("[data-ik]").forEach(el => { i[el.dataset.ik] = el.value; }); });
    b.allergenes = [...app.querySelectorAll("[data-all]:checked")].map(x => x.dataset.all);
  };
  const redessiner = () => { lire(); const y = scrollY; rcFormulaire(p); scrollTo(0, y); };
  $("#rc-photo").addEventListener("change", async e => { const fi = e.target.files && e.target.files[0]; if (!fi) return; lire(); if (b.photoUrl) URL.revokeObjectURL(b.photoUrl); b.photoUrl = ""; b.photo = await compresser(fi, "dressage"); const y = scrollY; rcFormulaire(p); scrollTo(0, y); });
  $("#rc-ajout").addEventListener("click", () => { lire(); b.ingr.push({n: "", q: "", u: "g"}); const y = scrollY; rcFormulaire(p); scrollTo(0, y); const l = app.querySelectorAll(".rc-ing input[data-ik=n]"); l[l.length - 1].focus(); });
  app.querySelectorAll("[data-rm]").forEach(x => x.addEventListener("click", () => { lire(); b.ingr.splice(+x.dataset.rm, 1); if (!b.ingr.length) b.ingr.push({n: "", q: "", u: "g"}); redessiner(); }));
  $("#rc-annuler").addEventListener("click", () => { brouRec = null; recVue = ancien ? ancien.id : ""; pageRecettes(p); scrollTo(0, 0); });
  $("#rc-ok").addEventListener("click", async () => {
    lire();
    const ingr = b.ingr.map(i => ({n: i.n.trim(), q: i.q.trim(), u: i.u})).filter(i => i.n || i.q);
    const okIngr = ingr.length && ingr.every(i => i.n && i.q && isFinite(parseFloat(i.q.replace(",", "."))));
    const manque = {resto: !fixe && !b.resto, nom: !b.nom.trim(), cat: !b.cat, portions: !(+b.portions >= 1), photo: !b.photo, ingr: !okIngr};
    app.querySelectorAll(".rc-f").forEach(el => el.classList.toggle("rc-manque", !!manque[el.id.slice(4)]));
    const premier = app.querySelector(".rc-manque"); if (premier) return premier.scrollIntoView({behavior: "smooth", block: "center"});
    const maintenant = new Date().toISOString();
    const f = {id: ancien ? ancien.id : "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), resto: fixe || b.resto, nom: b.nom.trim(), cat: b.cat,
      portions: Math.round(+b.portions), assiette: b.assiette.trim(), temps: b.temps.trim(), ingr, etapes: b.etapes.trim(), dressage: b.dressage.trim(), allergenes: b.allergenes,
      photo: b.photo, cree: ancien ? ancien.cree : maintenant, modifie: maintenant};
    const bt = $("#rc-ok"); bt.disabled = true; bt.textContent = "Enregistrement…";
    try { await rcEcrire(f); } catch(e) { bt.disabled = false; bt.textContent = "💾 Enregistrer"; return alert("Enregistrement impossible sur cet appareil (mémoire pleine ?)."); }
    recettesCache = recettesCache.filter(x => x.id !== f.id).concat(f); brouRec = null; recVue = f.id; portionsRec = 0; pageRecettes(p); scrollTo(0, 0);
  });
}

