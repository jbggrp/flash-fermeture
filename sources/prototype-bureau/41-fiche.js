/* ---------- Fiche ---------- */
async function ouvrirFiche(){
  ecran = "fiche"; sig.apprenti = sig.tuteur = null; modif = false; afficherStatut("");
  enTete(lecture() ? "Consultation" : resp() ? "Fiche de mon équipe" : "Mon dossier", cible.nom, `${titreFiche(cible.fiche)} · ${libelleMois(mois)}`, "← Évaluations");
  barre(false); app.innerHTML = `<section class="card"><p class="intro" style="margin:0">Chargement…</p></section>`;
  const qui = cible, quand = mois, encore = () => ecran === "fiche" && cible === qui && mois === quand;   // toujours sur cette fiche ?
  let r; try { r = await appel("lire", {personne: cible.nom, mois}); } catch(e) { if (encore()) ecranErreur(ouvrirFiche); return; }
  if (!encore()) return;
  if (!r.ok){ if (r.erreur === "code") return deconnecter(); app.innerHTML = `<section class="card"><div class="statut ko">Erreur : ${esc(r.erreur)}</div></section>`; return; }
  statut = r.statut || ""; historique = (r.historique || []).filter(x => x.mois >= DEBUT_FICHES);
  fiche = r.donnees || {}; fiche.apprenti = fiche.apprenti || {}; fiche.tuteur = fiche.tuteur || {};
  // brouillon gardé sur l'appareil (saisie sans connexion)
  try { const loc = JSON.parse(localStorage.getItem(cleLocale())); if (loc && statut !== "finalisée" && !lecture()){ if (resp()) Object.assign(fiche.tuteur, loc.tuteur || {}); else Object.assign(fiche.apprenti, loc.apprenti || {}); } } catch(e) {}
  rendu();
}
const cleLocale = () => `flash-jbg-proto-bureau-${session.nom}-${cible.nom}-${mois}`;
function sauverLocal(){ if (lecture()) return; try { localStorage.setItem(cleLocale(), JSON.stringify(resp() ? {tuteur: fiche.tuteur} : {apprenti: fiche.apprenti})); } catch(e) {} }

function blocMois(){
  return `<section class="card"><h2>Mois</h2><div class="mois tous">${listeMois().map(m => {
      const h = historique.find(x => x.mois === m), n = partiesFaites(m === mois ? statut : h ? h.statut : "");
      return `<button type="button" data-m="${m}" class="p${n[0]}${m===mois?" on":""}">${libelleMois(m)} · ${n}</button>`; }).join("")}</div></section>`;
}
function blocHistorique(){
  const fin = historique.filter(h => h.statut === "finalisée" && h.mois !== mois);
  return fin.length ? `<section class="card"><h2>🗂️ Fiches terminées</h2><div class="hist">${fin.map(h => `<a href="#" data-hm="${esc(h.mois)}">${esc(libelleMois(h.mois))}<span>Voir / envoyer le PDF ›</span></a>`).join("")}</div></section>` : "";
}
function blocSignature(qui, label){
  const img = qui === "apprenti" ? fiche.apprenti.signature : fiche.tuteur.signature;
  const id = qui === "apprenti" ? "f-sa" : "f-st";
  if (img) return `<div class="f" id="${id}"><label class="l">${label}</label><div class="sig a" style="height:auto"><img src="${img}" alt="Signature" style="display:block;width:100%;max-height:160px;object-fit:contain"></div><button type="button" class="effacer" data-refaire="${qui}">Refaire la signature</button></div>`;
  return `<div class="f" id="${id}"><label class="l">${label} <span class="req">*</span></label><div class="sig" id="sig-${qui}"><canvas></canvas><div class="ph">Signe ici avec le doigt (ou la souris)</div></div><button type="button" class="effacer" data-eff="${qui}">Effacer</button></div>`;
}

function rendu(){
  const R = resp(), fini = statut === "finalisée", edition = !lecture() && (!fini || (R && modif));
  const objs = objectifs(cible.fiche), A = fiche.apprenti, T = fiche.tuteur;
  T.notes = T.notes || {}; T.valeurs = T.valeurs || {}; A.auto = A.auto || {}; A.autoCom = A.autoCom || {};
  let h = blocMois();
  if (fini) h += `<section class="card"><div class="statut ok">✅ Fiche de ${esc(libelleMois(mois))} terminée : le PDF complet est prêt.${T.prochainRdv ? `<br>📅 Prochain rendez-vous : <b>${esc(dateFr(T.prochainRdv))}</b>` : ""}</div>
      <div class="stack" style="margin-top:12px"><button type="button" class="btn vert" id="pdf-wa">📤 Envoyer le PDF (WhatsApp…)</button><button type="button" class="btn sec" id="pdf-dl">⬇️ Télécharger le PDF</button></div>
      <div class="statut" id="pdf-info" hidden></div>
      ${R && !modif ? `<button type="button" class="lien" id="corriger">Corriger la fiche (le PDF sera refait)</button>` : ""}</section>`;

  if (lecture()) h += ficheLecture(objs, A, T, fini);
  if (!R && !fini && !lecture()){
    if (statut === "envoyée") h += `<section class="card"><div class="statut ok">✅ Ta partie a été envoyée${A.envoyeLe ? " le " + esc(dateFr(A.envoyeLe)) : ""}. ${esc(session.responsable || "Ton responsable")} va compléter la sienne. Tu peux encore la modifier d'ici là.</div></section>`;
    h += `<section class="card"><h2>📝 Ma partie</h2><p class="intro">Pour chaque objectif, dis comment tu estimes ton mois (facultatif). Ton responsable le verra avant de compléter la fiche.</p>
      ${objs.map(o => `<div class="obj"><p class="t"><b>${o.n}. ${esc(o.titre)}</b> : ${esc(o.texte)}</p>
        <div class="seg" data-auto="${o.n}">${NOTES.map((x,i) => `<button type="button" data-v="${x}" class="${A.auto[o.n]===x?"on":""} v${i+1}">${x}</button>`).join("")}</div>
        <input type="text" data-acom="${o.n}" placeholder="Mon commentaire (facultatif)" value="${esc(A.autoCom[o.n])}"></div>`).join("")}</section>
      <section class="card"><h2>💬 Mon bilan</h2>
        <div class="f" id="f-com"><label class="l" for="a-com">Mon commentaire du mois <span class="req">*</span></label><textarea id="a-com" data-a="commentaire" placeholder="Ce que tu retiens du mois, tes réussites, tes difficultés">${esc(A.commentaire)}</textarea></div>
        <div class="f"><label class="l" for="a-bes">Mes besoins d'accompagnement <span class="opt">(facultatif)</span></label><textarea id="a-bes" data-a="besoins" placeholder="Formation, outils, missions que tu aimerais">${esc(A.besoins)}</textarea></div>
        ${blocSignature("apprenti", "Ma signature")}
      </section>`;
  }
  if (R && edition){
    const envoye = A.envoyeLe ? `${esc(cible.nom)} a envoyé sa partie le ${esc(dateFr(A.envoyeLe))}.` : `${esc(cible.nom)} n'a pas encore envoyé sa partie : vous pouvez la remplir ensemble pendant le point.`;
    h += `<section class="card"><h2>👤 Le point</h2><p class="intro">${envoye}</p><div class="row2">
        <div class="f" id="f-tnom"><label class="l" for="t-nom">${sal(cible.fiche) ? "Directeur d'exploitation" : "Tuteur"} <span class="req">*</span></label><input type="text" id="t-nom" data-t="tuteurNom" placeholder="Prénom NOM" value="${esc(T.tuteurNom || session.nom)}"></div>
        <div class="f" id="f-tdate"><label class="l" for="t-date">Date du point <span class="req">*</span></label><input type="date" id="t-date" data-t="datePoint" value="${esc(T.datePoint || iso(new Date()))}"></div></div>
        <div class="f" id="f-trdv"><label class="l" for="t-rdv">Date du prochain rendez-vous <span class="req">*</span></label><input type="date" id="t-rdv" data-t="prochainRdv" value="${esc(T.prochainRdv || "")}"></div></section>`;   /* Léo 18/12 */
    const sec = (titre, liste) => `<section class="card"><h2>${titre}<span class="cpt" data-cpt="${titre}"></span></h2>${liste.map(o => {
        const n = T.notes[o.n] || {}, a = A.auto[o.n], trous = (o.texte.match(/___/g) || []).length;
        return `<div class="obj" id="o-${o.n}"><p class="t"><b>${o.n}. ${esc(o.titre)}</b> : ${esc(o.texte)}</p>
          ${a || A.autoCom[o.n] ? `<p class="auto">Auto-évaluation de ${esc(cible.nom)} : <b>${esc(a || "—")}</b>${A.autoCom[o.n] ? " · « " + esc(A.autoCom[o.n]) + " »" : ""}</p>` : ""}
          ${trous ? `<div class="val">Chiffre fixé : ${Array.from({length: trous}, (_, k) => `<input type="number" inputmode="decimal" data-val="${o.n}-${k}" value="${esc((T.valeurs[o.n] || [])[k])}">`).join("")}</div>` : ""}
          <div class="seg" data-note="${o.n}">${NOTES.map((x,i) => `<button type="button" data-v="${x}" class="${n.r===x?"on":""} v${i+1}">${x}</button>`).join("")}</div>
          <input type="text" data-com="${o.n}" placeholder="${n.r && n.r !== "Atteint" ? "Commentaire (obligatoire)" : "Commentaire (facultatif)"}" value="${esc(n.c)}"></div>`; }).join("")}</section>`;
    h += sec("Objectifs communs", objs.filter(o => o.commun)) + sec("Objectifs métier", objs.filter(o => !o.commun));
    const zone = (id, cle, label, oblig, ph) => `<div class="f" id="f-${id}"><label class="l" for="${id}">${label} ${oblig ? `<span class="req">*</span>` : `<span class="opt">(facultatif)</span>`}</label><textarea id="${id}" data-t="${cle}" placeholder="${ph||""}">${esc(T[cle] ?? "")}</textarea></div>`;
    h += `<section class="card"><h2>📋 Bilan du mois</h2>
      ${zone("t-forts","forts","Points forts",true)}${zone("t-amel","ameliorer","Points à améliorer",true)}${zone("t-prio","prioritaires","Objectifs prioritaires du mois prochain",true)}
      ${zone("t-bes","besoins","Besoins d'accompagnement (formation, outils, missions à confier)",false)}
      <div class="f" id="f-acom"><label class="l" for="t-acom">Commentaire de ${esc(cible.nom)} <span class="req">*</span></label><textarea id="t-acom" data-ap="commentaire" placeholder="Écrit par la personne avant le point, ou pendant le point">${esc(A.commentaire)}</textarea></div>
      ${A.besoins ? `<div class="f"><label class="l">Besoins exprimés par ${esc(cible.nom)}</label><div class="lu">${esc(A.besoins)}</div></div>` : ""}
      <div class="f" id="f-appr"><label class="l">Appréciation globale <span class="req">*</span></label><div class="seg app4" data-appr="1">${appreciations(cible.fiche).map((x,i) => `<button type="button" data-v="${x}" class="${T.appreciation===x?"on":""} ${["v3","v2","v1","v1"][i]}">${x}</button>`).join("")}</div></div>
    </section>
    <section class="card"><h2>✍️ Signatures</h2>
      ${blocSignature("apprenti", "Signature de " + esc(cible.nom))}
      ${blocSignature("tuteur", sal(cible.fiche) ? "Signature du directeur d'exploitation" : "Signature du tuteur")}
    </section>`;
  }
  h += blocHistorique();
  app.innerHTML = h;
  lier(); maj();
}

// Vue siège : tout est affiché, rien n'est modifiable
function ficheLecture(objs, A, T, fini){
  const lu = (label, v) => v ? `<div class="f"><label class="l">${label}</label><div class="lu">${esc(v)}</div></div>` : "";
  const etat = fini ? "" : `<section class="card"><div class="statut">👁️ Consultation seulement · <b>${partiesFaites(statut)}</b> : ${statut === "envoyée" ? esc(cible.nom) + " a envoyé sa partie, " + esc(cible.responsable || "le responsable") + " doit compléter la sienne." : statut === "brouillon" ? "fiche en cours de remplissage." : "fiche pas encore commencée."}</div></section>`;
  if (!statut) return etat;
  const notes = T.notes || {};
  return etat + `<section class="card"><h2>🎯 Objectifs</h2>${objs.map(o => { const n = notes[o.n] || {}, a = A.auto[o.n];
      return `<div class="obj"><p class="t"><b>${o.n}. ${esc(o.titre)}</b></p>
        ${a || A.autoCom[o.n] ? `<p class="auto">Auto-évaluation : <b>${esc(a || "—")}</b>${A.autoCom[o.n] ? " · « " + esc(A.autoCom[o.n]) + " »" : ""}</p>` : ""}
        ${n.r || n.c ? `<p class="auto">${sal(cible.fiche) ? "Directeur" : "Tuteur"} : <b>${esc(n.r || "—")}</b>${n.c ? " · « " + esc(n.c) + " »" : ""}</p>` : ""}</div>`; }).join("")}</section>
    <section class="card"><h2>📋 Bilan</h2>${lu("Commentaire de " + esc(cible.nom), A.commentaire)}${lu("Besoins exprimés", A.besoins)}
      ${lu("Points forts", T.forts)}${lu("Points à améliorer", T.ameliorer)}${lu("Objectifs prioritaires du mois prochain", T.prioritaires)}${lu("Besoins d'accompagnement", T.besoins)}${lu("Appréciation globale", T.appreciation)}${lu("Date du prochain rendez-vous", T.prochainRdv ? dateFr(T.prochainRdv) : "")}
      ${!A.commentaire && !T.forts ? `<p class="intro">Rien de rempli pour l'instant.</p>` : ""}</section>`;
}

function lier(){
  app.querySelectorAll("[data-m]").forEach(b => b.addEventListener("click", () => { mois = b.dataset.m; ouvrirFiche(); }));
  app.querySelectorAll("[data-hm]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); mois = a.dataset.hm; ouvrirFiche(); }));
  const seg = (sel, f) => app.querySelectorAll(sel).forEach(s => s.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    s.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); f(s, b.dataset.v); maj();
  }));
  seg("[data-auto]", (s, v) => fiche.apprenti.auto[s.dataset.auto] = v);
  app.querySelectorAll("[data-acom]").forEach(el => el.addEventListener("input", () => { fiche.apprenti.autoCom[el.dataset.acom] = el.value; maj(); }));
  seg("[data-note]", (s, v) => { const n = s.dataset.note; fiche.tuteur.notes[n] = {...(fiche.tuteur.notes[n]||{}), r: v};
    const c = app.querySelector(`[data-com="${n}"]`); c.placeholder = v !== "Atteint" ? "Commentaire (obligatoire)" : "Commentaire (facultatif)"; if (v !== "Atteint") c.focus(); });
  seg("[data-appr]", (s, v) => fiche.tuteur.appreciation = v);
  app.querySelectorAll("[data-a]").forEach(el => el.addEventListener("input", () => { fiche.apprenti[el.dataset.a] = el.value; maj(); }));
  app.querySelectorAll("[data-ap]").forEach(el => el.addEventListener("input", () => { fiche.apprenti[el.dataset.ap] = el.value; maj(); }));
  app.querySelectorAll("[data-t]").forEach(el => el.addEventListener("input", () => { fiche.tuteur[el.dataset.t] = el.value; maj(); }));
  app.querySelectorAll("[data-com]").forEach(el => el.addEventListener("input", () => { const n = el.dataset.com; fiche.tuteur.notes[n] = {...(fiche.tuteur.notes[n]||{}), c: el.value}; maj(); }));
  app.querySelectorAll("[data-val]").forEach(el => el.addEventListener("input", () => { const [n, k] = el.dataset.val.split("-"); (fiche.tuteur.valeurs[n] = fiche.tuteur.valeurs[n] || [])[+k] = el.value; maj(); }));
  ["apprenti","tuteur"].forEach(qui => { const z = $("#sig-" + qui); if (z) sig[qui] = pad(z, maj); });
  app.querySelectorAll("[data-eff]").forEach(b => b.addEventListener("click", () => { sig[b.dataset.eff].effacer(); maj(); }));
  app.querySelectorAll("[data-refaire]").forEach(b => b.addEventListener("click", () => { (b.dataset.refaire === "apprenti" ? fiche.apprenti : fiche.tuteur).signature = ""; rendu(); }));
  if (resp()){ const tn = fiche.tuteur; if (!tn.tuteurNom) tn.tuteurNom = session.nom; if (!tn.datePoint) tn.datePoint = iso(new Date()); }
  const c = $("#corriger"); if (c) c.addEventListener("click", () => { modif = true; rendu(); });
  const wa = $("#pdf-wa"); if (wa) wa.addEventListener("click", envoyerPdf);
  const dl = $("#pdf-dl"); if (dl) dl.addEventListener("click", () => telecharger(fichierPdf()));
}

/* Zone de signature au doigt / à la souris */
function pad(zone, change){
  const cv = zone.querySelector("canvas"), ctx = cv.getContext("2d");
  let vide = true, enCours = false, dernier = null;
  const taille = () => { const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1; cv.width = r.width * d; cv.height = r.height * d; ctx.scale(d, d); ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#17181a"; };
  taille();
  const pt = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener("pointerdown", e => { enCours = true; dernier = pt(e); cv.setPointerCapture(e.pointerId); e.preventDefault(); });
  cv.addEventListener("pointermove", e => { if (!enCours) return; const p = pt(e); ctx.beginPath(); ctx.moveTo(...dernier); ctx.lineTo(...p); ctx.stroke(); dernier = p;
    if (vide){ vide = false; zone.classList.add("a"); change(); } });
  ["pointerup","pointercancel","pointerleave"].forEach(t => cv.addEventListener(t, () => enCours = false));
  // image réduite (garde la fiche légère dans le fichier Google)
  const petite = () => { const c2 = document.createElement("canvas"); c2.width = 450; c2.height = 120; const x = c2.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, 450, 120); x.drawImage(cv, 0, 0, 450, 120); return c2.toDataURL("image/jpeg", 0.7); };
  return { vide: () => vide, image: petite, effacer: () => { ctx.clearRect(0, 0, cv.width, cv.height); vide = true; zone.classList.remove("a"); } };
}
function prendreSignatures(){
  if (sig.apprenti && !sig.apprenti.vide()) fiche.apprenti.signature = sig.apprenti.image();
  if (sig.tuteur && !sig.tuteur.vide()) fiche.tuteur.signature = sig.tuteur.image();
}
const signe = qui => !!((qui === "apprenti" ? fiche.apprenti : fiche.tuteur).signature || (sig[qui] && !sig[qui].vide()));

