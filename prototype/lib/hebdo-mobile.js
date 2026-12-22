/* Points hebdo du siège au format téléphone.
   hebdoMobile.lire(octets)  : lit le PDF « Bilan de la semaine » et rend ses chiffres (objet simple, gardé dans le cache de l'appareil).
   hebdoMobile.montrer(d, o) : affiche le tableau en plein écran, même présentation que le PDF, tout visible sans défiler (Léo 22/12).
   Rien n'est inventé : tout vient du texte du PDF. Seules les hauteurs des barres (part du midi, météo, vert / rouge) sont lues sur le dessin.
   Une ligne du PDF que l'on ne sait pas ranger va dans d.inconnues : un bandeau prévient et renvoie vers le PDF.
   PDF d'un autre modèle : lire() échoue, l'appli propose le PDF. Si le modèle du PDF change, adapter ranger() et augmenter VERSION. */
window.hebdoMobile = (() => {
  const VERSION = 2;
  const JOURS = {L:"Lun", M:"Mar", J:"Jeu", V:"Ven", S:"Sam", D:"Dim"};
  const VERT = "30,123,69", ROUGE = "180,35,24", SOLEIL = "245,179,1", PLUIE = "59,130,246", TIRET = "31,41,55";
  let moteur = null;
  function pdfjs(){
    if (!moteur) moteur = import(new URL("lib/pdfjs/pdf.min.mjs", document.baseURI).href).then(m => {
      m.GlobalWorkerOptions.workerSrc = new URL("lib/pdfjs/pdf.worker.min.mjs", document.baseURI).href; return m;
    }).catch(e => { moteur = null; throw e; });
    return moteur;
  }
  const nombre = t => parseFloat(String(t).replace(/−/g, "-").replace(/[^\d,.\-]/g, "").replace(",", "."));

  /* Texte du PDF, ligne par ligne, dans l'ordre d'écriture */
  function lignesDe(items, haut){
    const l = []; let c = null;
    for (const i of items){
      if (!i.str) continue;
      const x = i.transform[4], y = haut - i.transform[5], t = i.str.replace(/\s/g, " ");
      if (!t.trim()) { if (c) c.t += " "; continue; }   // espace : sa largeur annoncée n'est pas fiable
      if (c && Math.abs(c.y - y) < 2 && x >= c.fin - 2) { c.t += (x - c.fin > 1 && !/ $/.test(c.t) && !/^ /.test(t) ? " " : "") + t; c.fin = x + i.width; }
      else l.push(c = {t, x, y, fin: x + i.width});
    }
    l.forEach(o => { o.t = o.t.replace(/ +/g, " ").trim(); o.cx = (o.x + o.fin) / 2; });
    return l;
  }
  /* Formes pleines ou tracées du PDF : couleur et cadre */
  function formesDe(ops, OPS, haut){
    const f = [], pile = []; let m = [1, 0, 0, 1, 0, 0], plein = "", trait = "", cadre = null;
    const pt = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    ops.fnArray.forEach((fn, i) => {
      const a = ops.argsArray[i];
      if (fn === OPS.save) pile.push([m, plein, trait]);
      else if (fn === OPS.restore) { if (pile.length) [m, plein, trait] = pile.pop(); }
      else if (fn === OPS.transform) m = [m[0]*a[0]+m[2]*a[1], m[1]*a[0]+m[3]*a[1], m[0]*a[2]+m[2]*a[3], m[1]*a[2]+m[3]*a[3], m[0]*a[4]+m[2]*a[5]+m[4], m[1]*a[4]+m[3]*a[5]+m[5]];
      else if (fn === OPS.setFillRGBColor) plein = Array.from(a).join();
      else if (fn === OPS.setStrokeRGBColor) trait = Array.from(a).join();
      else if (fn === OPS.constructPath) cadre = a[2];
      else if ((fn === OPS.fill || fn === OPS.eoFill || fn === OPS.stroke) && cadre) {
        const [x1, y1] = pt(cadre[0], cadre[1]), [x2, y2] = pt(cadre[2], cadre[3]);
        f.push({c: fn === OPS.stroke ? trait : plein, x: Math.min(x1, x2), y: haut - Math.max(y1, y2), l: Math.abs(x2 - x1), h: Math.abs(y2 - y1)});
      }
    });
    return f;
  }

  function ranger(lignes, formes){
    const d = {version: VERSION, periode: "", ca: null, couvert: null, doubles: null, salaires: null, banque: null, top: [], flop: [], presences: null, info: "", plats: null, jours: [], cats: null, notes: [], inconnues: []};
    let s = "", m, liste = null, attente = null, yTitreJours = 0;
    const etat = x => x === "✔" ? "ok" : x === "✘" ? "ko" : "";
    // hauteur du trait d'objectif, en proportion de la barre (0 = pas de trait)
    const cibleDe = (cx, b) => { const f = formes.find(f => f.c === TIRET && f.l > 25 && f.l < 60 && f.h < 3 && f.x < cx && f.x + f.l > cx && f.y > b.y - 40 && f.y < b.y + b.h); return f ? (b.y + b.h - f.y) / b.h : 0; };
    for (const o of lignes){
      const t = o.t, inconnue = () => d.inconnues.push(t);
      // titres
      if (t.replace(/ /g, "") === "BILANDELASEMAINE" || /^✔ vert/.test(t)) continue;
      if (!d.periode && (m = t.match(/(?:^| )(Du \d.*\d{4})$/))) { d.periode = m[1]; continue; }
      if (!d.periode && !d.ca && t === t.toUpperCase()) continue;   // nom du restaurant : déjà en tête de page
      if (t === "Chiffre d'affaires jour par jour") { s = "jours"; yTitreJours = o.y; continue; }
      if (m = t.match(/^Chiffre d'affaires (?:([✔✘]) )?(\S.*)$/)) { s = "ca"; d.ca = {etat: etat(m[1]), val: m[2], note: "", vs: ""}; continue; }
      if (m = t.match(/^Couvert moyen (?:([✔✘]) )?([\d ,]+ €)$/)) { s = "couvert"; d.couvert = {etat: etat(m[1]), val: m[2], note: "", parts: []}; continue; }
      if (m = t.match(/^Doubles et eau (?:([✔✘]) )?(\S.*)$/)) { s = "doubles"; d.doubles = {etat: etat(m[1]), val: m[2], note: "", parts: []}; continue; }
      if (m = t.match(/^Salaires \/ CA (?:([✔✘]) )?(\S.*)$/)) { s = "salaires"; d.salaires = {etat: etat(m[1]), val: m[2], note: "", max: "", jours: []}; continue; }
      if (m = t.match(/^Banque d'heures ([+−-]?\d+h\d+)$/)) { s = "banque"; d.banque = {total: m[1], equipes: []}; continue; }
      if (t === "Top 3" || t === "Flop 3") { s = "podium"; liste = t === "Top 3" ? d.top : d.flop; continue; }
      if (/^Présences non signées/.test(t)) { s = "presences"; d.presences = {titre: t, texte: ""}; continue; }
      if (/^ℹ/.test(t)) { s = "info"; d.info = t.replace(/^ℹ */, ""); continue; }
      if (t === "Plats de la semaine") { s = "plats"; d.plats = {note: "", plus: [], moins: [], autres: ""}; liste = null; continue; }
      if (t === "Part du CA par catégorie") { s = "cats"; d.cats = {note: "", lignes: []}; continue; }
      if (/^Montants TTC/.test(t)) { s = "notes"; d.notes.push(t); continue; }
      // contenu
      if (s === "ca") {
        if (attente) { d.ca[attente] = t; attente = null; }
        else if (t === "Objectif semaine") attente = "objectif";
        else if (/^Même semaine \d{4}$/.test(t)) { d.ca.an = t.slice(-4); attente = "n1"; }
        else if (t === "Cette semaine") attente = "semaine";
        else if (m = t.match(/^(.*?) ?(vs \d{4} : .*)$/)) { d.ca.note = d.ca.note || m[1]; d.ca.vs = m[2]; }
        else if (!d.ca.note) d.ca.note = t;
        else inconnue();
      } else if (s === "couvert" || s === "doubles") {
        const b = d[s], p = b.parts[b.parts.length - 1];
        if (/^[\d ,]+ [€%]$/.test(t)) {
          const barre = formes.find(f => f.l > 15 && f.h > 3 && f.x < o.cx && f.x + f.l > o.cx && f.y > o.y - 3 && f.y < o.y + 20 && f.c !== TIRET);
          b.parts.push({val: t, nom: "", note: "", etat: barre && barre.c === VERT ? "ok" : barre && barre.c === ROUGE ? "ko" : "", cible: barre ? cibleDe(o.cx, barre) : 0});
        }
        else if (p && !p.nom) p.nom = t;
        else if (p && !p.note) { p.note = t; if (!p.etat && (m = t.match(/^objectif ([\d,]+) %$/))) p.etat = nombre(p.val) >= nombre(m[1]) ? "ok" : "ko"; }   // barre à zéro : pas de couleur à lire
        else if (!p && !b.note) b.note = t;
        else inconnue();
      } else if (s === "salaires") {
        const j = d.salaires.jours, p = j[j.length - 1];
        if (/^\d+(,\d+)?$/.test(t)) j.push({v: t, j: ""});
        else if (/^[LMJVSD]$/.test(t) && p && !p.j) p.j = t === "M" && j.length > 1 && j[j.length - 2].j === "Mar" ? "Mer" : JOURS[t];
        else if (m = t.match(/^[- ]*([\d.,]+ %) max/)) d.salaires.max = m[1];
        else if (!j.length && !d.salaires.note) d.salaires.note = t;
        else inconnue();
      } else if (s === "banque") {
        const e = d.banque.equipes, q = e[e.length - 1];
        if (m = t.match(/^(.+?) ([+−-]?\d+h\d+)$/)) { if (!q) inconnue(); else if (m[1] === "Total") q.total = m[2]; else q.gens.push([m[1], m[2]]); }
        else if (!q || q.total) e.push({nom: t, total: "", gens: []});
        else inconnue();
      } else if (s === "podium") {
        if (/^[▲▼]/.test(t)) liste.push(t.replace(/^[▲▼] */, ""));
        else if (liste.length) liste[liste.length - 1] += " " + t;
        else inconnue();
      } else if (s === "presences") d.presences.texte += (d.presences.texte ? " " : "") + t;
      else if (s === "info") d.info += " " + t;
      else if (s === "plats") {
        if (/^▲ Les plus vendus/.test(t)) liste = d.plats.plus;
        else if (/^▼ Les moins vendus/.test(t)) liste = d.plats.moins;
        else if (liste && (m = t.match(/^\d+\. (.+) (\d[\d ]*)$/))) liste.push([m[1], m[2]]);
        else if (/^\+ \d+ autres/.test(t)) d.plats.autres = t;
        else if (!liste && !d.plats.note) d.plats.note = t;
        else inconnue();
      } else if (s === "jours") {
        const p = d.jours[d.jours.length - 1];
        if (/^Midi \(/.test(t) || (!p && /^(Soir|Objectif du jour|Même jour \d{4})/.test(t))) { if (m = t.match(/Même jour (\d{4})/)) d.anJours = m[1]; }
        else if (m = t.match(/^(?:([✔✘]) )?([\d ]+ €)$/)) d.jours.push({etat: etat(m[1]), ca: m[2], ecart: "", nom: "", obj: "", n1: "", meteo: "", ciel: "", midi: null});
        else if (p && /^[+−-]?[\d ,]+ %$/.test(t)) p.ecart = t;
        else if (p && !p.nom && /^(Lun|Mar|Mer|Jeu|Ven|Sam|Dim) \d+$/.test(t)) { p.nom = t; p.cx = o.cx; p.yNom = o.y; }
        else if (p && (m = t.match(/^obj\. (.+)$/))) p.obj = m[1];
        else if (p && (m = t.match(/^N-1 (.+)$/))) p.n1 = m[1];
        else if (p && /°C$/.test(t)) p.meteo = t.replace("→", " à ");
        else if (p && /^météo/.test(t)) p.meteo = "";
        else inconnue();
      } else if (s === "cats") {
        if (m = t.match(/^(.+?) ([\d,]+ %)(?: (=|[+−-][\d,]+ pt))?$/)) d.cats.lignes.push({nom: m[1], pct: m[2], ecart: m[3] || ""});
        else if (/^en % du CA/.test(t)) d.cats.note = t;
        else if (/^(Même sem\. \d{4}|Cette semaine|Écart)/.test(t)) { if (m = t.match(/^Même sem\. (\d{4})/)) d.cats.an = m[1]; }
        else inconnue();
      } else if (s === "notes") d.notes.push(t);
      else inconnue();
    }
    d.titre = (lignes.find(o => o.t === o.t.toUpperCase() && /[A-Z]{3}/.test(o.t) && o.t.replace(/ /g, "") !== "BILANDELASEMAINE") || {t: ""}).t.replace(/ Du .*$/, "");
    dessinJours(d, formes, yTitreJours);
    controler(d);
    return d;
  }
  /* Part du midi et ciel : lus sur le dessin. Si les barres ne sont pas proportionnelles au CA, la part du midi n'est pas affichée. */
  function dessinJours(d, formes, yTitre){
    const larg = f => f.l > 12 && f.l < 40 && f.h > 0;
    let teinteMidi = "";
    d.jours.forEach(j => {
      if (!j.cx) return;
      const b = formes.filter(f => larg(f) && f.h > .2 && f.x < j.cx && f.x + f.l > j.cx && f.y > yTitre && f.y + f.h < j.yNom && f.c !== TIRET).sort((x, y) => y.y - x.y);
      if (b.length === 2) { j.midi = b[0].h / (b[0].h + b[1].h); j.haut = b[0].h + b[1].h; teinteMidi = b[0].c; d.clair = b[0].c; d.fonce = b[1].c; }
      else if (b.length === 1) { j.seule = b[0].c; j.haut = b[0].h; }   // un seul service ce jour-là
      const ciel = formes.filter(f => f.y > j.yNom && f.y < j.yNom + 48 && Math.abs(f.x - j.cx) < 14).map(f => f.c);
      const soleil = ciel.includes(SOLEIL), pluie = ciel.includes(PLUIE), nuage = ciel.some(c => c === "174,182,193" || c === "154,165,177");
      j.ciel = pluie ? "🌧️" : soleil && nuage ? "⛅" : soleil ? "☀️" : nuage ? "☁️" : "";
    });
    if (teinteMidi) d.jours.forEach(j => { if (j.seule) j.midi = j.seule === teinteMidi ? 1 : 0; });
    const r = d.jours.filter(j => j.midi != null && nombre(j.ca) > 0).map(j => j.haut / nombre(j.ca)), med = r.slice().sort((a, b) => a - b)[r.length >> 1];
    const juste = r.length && r.every(x => Math.abs(x / med - 1) < .06);
    d.jours.forEach(j => { if (!juste) j.midi = null; delete j.haut; delete j.seule; delete j.cx; delete j.yNom; });
  }
  /* Mauvais modèle = erreur (l'appli propose le PDF) ; petit écart = signalé dans la page */
  function controler(d){
    if (!d.periode || !d.ca || !d.ca.semaine || !d.ca.objectif || !d.salaires || !d.couvert || d.jours.length !== 7 || d.jours.some(j => !j.nom)) throw new Error("modèle de PDF non reconnu");
    const somme = d.jours.reduce((a, j) => a + nombre(j.ca), 0);
    if (Math.abs(somme - nombre(d.ca.semaine)) > 10) d.inconnues.push("Total des jours différent du CA de la semaine");
    if (d.salaires.jours.length !== 7 || !d.salaires.max) d.inconnues.push("Salaires par jour incomplets");
    [["Banque d'heures", d.banque], ["Plats", d.plats], ["Catégories", d.cats && d.cats.lignes.length], ["Top 3", d.top.length]].forEach(([n, x]) => { if (!x) d.inconnues.push(n + " : absent"); });
  }
  async function lire(octets){
    const lib = await pdfjs();
    const tache = lib.getDocument({data: octets.slice(), isEvalSupported: false, disableFontFace: true, verbosity: 0});   // copie : le lecteur vide le tableau reçu
    try {
      const doc = await tache.promise;
      if (doc.numPages !== 1) throw new Error("modèle de PDF non reconnu");
      const page = await doc.getPage(1), haut = page.view[3];
      const [texte, ops] = await Promise.all([page.getTextContent(), page.getOperatorList()]);
      const d = ranger(lignesDe(texte.items, haut), formesDe(ops, lib.OPS, haut));
      // bandeau : couleur du fond, puis du nom, puis de la date
      const teintes = [];
      ops.fnArray.forEach((fn, i) => { if (teintes.length < 3 && fn === lib.OPS.setFillRGBColor) { const c = Array.from(ops.argsArray[i]).join(); if (!teintes.includes(c)) teintes.push(c); } });
      if (teintes[2] === "214,218,224") teintes[2] = teintes[1];   // bord des cases : la date a la couleur du nom
      d.teintes = teintes; return d;
    } finally { tache.destroy(); }
  }

  /* ---------- Tableau ---------- */
  const e = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]))
    .replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u00a0").replace(/ (?=[€%:!?])/g, "\u00a0");
  const signe = {ok: "✔ ", ko: "✘ ", "": ""};
  const pc = (x, max) => (max > 0 ? Math.max(0, Math.min(100, 100 * x / max)) : 0).toFixed(1) + "%";
  const sens = t => /^[−-]/.test(t) ? "ko" : /^\+/.test(t) ? "ok" : "";
  const CSS = `
#hebdo-vue{position:fixed;inset:0;z-index:60;background:#fff;color:#1f2937;font:10px/1.25 Arial,"Liberation Sans",Helvetica,sans-serif;display:flex;flex-direction:column}
#hebdo-vue *{box-sizing:border-box;min-width:0}#hebdo-vue b{font-weight:700}#hebdo-vue i,#hebdo-vue u,#hebdo-vue s,#hebdo-vue em{font-style:normal;text-decoration:none}
#hebdo-vue .hv-tete{flex:none;display:flex;align-items:center;gap:8px;min-height:44px;padding:0 6px;background:rgb(var(--fond));color:rgb(var(--date))}
#hebdo-vue .hv-tete button{flex:none;border:0;border-radius:9px;min-width:40px;height:34px;padding:0 9px;background:rgba(128,128,128,.28);color:inherit;font:700 13px Arial,sans-serif;cursor:pointer}
#hebdo-vue .hv-tete div{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;line-height:1.2}#hebdo-vue .hv-tete b{display:block;font-size:15px;letter-spacing:.03em;color:rgb(var(--titre));overflow:hidden;text-overflow:ellipsis}#hebdo-vue .hv-tete span{font-size:11.5px;font-weight:700}
#hebdo-vue .alerte{flex:none;background:#fbe7e8;color:#b42318;font-size:11px;font-weight:700;padding:4px 8px}
#hebdo-vue .zone{flex:1;position:relative;overflow:hidden}
.ht{position:absolute;left:0;top:0;transform-origin:0 0;padding:5px;display:grid;gap:5px;grid-template-columns:repeat(12,minmax(0,1fr));align-content:start}
.ht section{border:1px solid #d6dae0;border-radius:7px;padding:5px 6px;background:#fff;cursor:zoom-in;overflow:hidden;display:flex;flex-direction:column}
.ht .ok{color:#1e7b45}.ht .ko{color:#b42318}.ht .gr{color:#6b7280}
.ht h4{margin:0;font-size:10.5px;display:flex;justify-content:space-between;gap:4px;align-items:baseline;white-space:nowrap}.ht h4 b{font-size:11px}
.ht p{margin:0;font-size:7.8px;color:#6b7280;line-height:1.25}
.ht .k{grid-column:span 3}.ht.trois .k{grid-column:span 4}.ht .k h4{flex-wrap:wrap}.ht .jours{grid-column:1/-1}.ht .cats,.ht .banque,.ht .podium,.ht .plats{grid-column:span 6}.ht .pres{grid-column:1/-1}
.ht .barca{margin-top:3px;font-size:8px;color:#4b5563}.ht .barca i{display:block;height:13px;margin-top:1px}.ht .barca u{display:flex;align-items:center;justify-content:flex-end;height:100%;border-radius:3px;padding:0 3px;font-weight:700;font-size:8.5px;white-space:nowrap;min-width:46px;color:#fff}
.ht .barca .vise{border:1px dashed #1f2937;color:#1f2937}.ht .barca .gris{background:#c9ced6;color:#1f2937}
.ht .fok{background:#1e7b45}.ht .fko{background:#b42318}.ht .fc{background:rgb(var(--clair))}.ht .ff{background:rgb(var(--fonce))}.ht .fg{background:#c9ced6}
.ht .cols{flex:1;display:flex;gap:3px;margin-top:4px}.ht .cols>div{flex:1;display:flex;flex-direction:column;text-align:center;font-size:8px;line-height:1.2}
.ht .cols .v{display:block;font-size:8.5px;font-weight:700;white-space:nowrap}.ht .cols small{display:block;font-size:7px;color:#6b7280;white-space:nowrap}
.ht .tour{position:relative;flex:1 0 var(--hk,58px);display:flex;align-items:flex-end;justify-content:center;border-bottom:1px solid #d1d5db}.ht .tour>u{display:block;border-radius:2px 2px 0 0}.ht .tour>s,.ht .plafond{position:absolute;left:0;right:0;border-top:1.5px dashed #1f2937}
.ht .sal{position:relative}.ht .sal .v{font-size:7px;letter-spacing:-.02em}.ht:not(.trois) .sal .v{font-size:6.2px}
.ht .leg{display:flex;gap:7px;font-size:7.8px;color:#4b5563;flex-wrap:wrap}.ht .leg i{display:inline-block;width:6px;height:6px;border-radius:1px;margin-right:2px}.ht .leg i.t{width:9px;height:0;border-top:1.5px dashed #1f2937;vertical-align:middle;border-radius:0}
.ht .jours .tour{flex-basis:var(--hj,84px);justify-content:flex-start;padding:0 12%;gap:2px}.ht .jours .tour>s{left:6%;right:6%}.ht .jours .v{font-size:8.5px;position:absolute;left:-4px;right:-4px;line-height:1.1;letter-spacing:-.02em}
.ht .jours .pile{flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:1px}.ht .jours .pile u,.ht .jours .n1{display:block;border-radius:1px}.ht .jours .n1{width:16%}
.ht.large .jours small{font-size:6.4px;letter-spacing:-.02em}
.ht .jours b.n{font-size:8.8px;display:block;margin-top:1px}
.ht .cat{display:grid;grid-template-columns:34% 1fr 30px;gap:4px;align-items:center;font-size:8px;line-height:1.36;white-space:nowrap}.ht .cat.sans{grid-template-columns:34% 1fr}.ht .cat>span:first-child{text-align:right;overflow:hidden;text-overflow:ellipsis}.ht .cat em{text-align:right;font-weight:700}
.ht .cat .b{display:flex;align-items:center;gap:3px}.ht .cat .b i{width:calc(100% - 30px);display:block}.ht .cat .b u{display:block;height:3px;border-radius:1px;margin:.5px 0}.ht .cat .b u:only-child{height:5px}.ht .cat .b b{font-size:7.8px}
.ht .eq{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:2px}.ht .l{display:flex;justify-content:space-between;gap:4px;font-size:8.4px;line-height:1.4;white-space:nowrap}.ht .l b{flex:none}.ht .l span{overflow:hidden;text-overflow:ellipsis}.ht .eq h5{margin:0;font-size:8.8px;border-bottom:1px solid #d6dae0}.ht .l.tot{font-weight:700;border-top:1px solid #d6dae0}
.ht h5{margin:0;font-size:9.5px}.ht .pod{font-size:8.8px;line-height:1.3}.ht .podium h5+div{margin-bottom:2px}
.ht .info{background:#eef2f7;border-radius:4px;padding:2px 4px;color:#1f2937;margin-top:auto}
/* écran large (ordinateur, téléphone couché) : la même disposition que le PDF */
.ht.large{grid-template-columns:repeat(12,minmax(0,1fr)) minmax(0,4.4fr);grid-template-rows:auto auto auto auto 1fr}
.ht.large .k{grid-row:1/3}.ht.large .jours{grid-column:1/7;grid-row:3/6}.ht.large .cats{grid-column:7/13;grid-row:3/6}
.ht.large .banque,.ht.large .podium,.ht.large .plats,.ht.large .pres{grid-column:13}.ht.large .banque{grid-row:1}.ht.large .podium{grid-row:2/4}.ht.large .pres{grid-row:4}.ht.large .plats{grid-row:5}
/* Lecture reposante (Léo 22/12) : fond gris clair sans cadres, rouge et vert adoucis, gras réservé aux chiffres clés */
#hebdo-vue{background:#f3f2ef;color:#2b2f36}
.ht{padding:7px;gap:7px}
.ht section{border:0;border-radius:10px;padding:8px 9px}
.ht .ok{color:#3b8561}.ht .ko{color:#bd5148}.ht .gr,.ht p,.ht .leg,.ht .barca,.ht .cols small{color:#727883}
.ht h4{font-size:10.5px;font-weight:600;color:#4b515b}.ht h4 b{font-size:13px}
.ht .fok{background:#9ccbb0}.ht .fko{background:#e6a9a2}.ht .barca .fok,.ht .barca .fko{color:#2b2f36}
.ht .barca u{border-radius:5px;font-weight:600}.ht .barca .vise{border-color:#a3a8b0;color:#5b616b}.ht .barca .gris,.ht .fg{background:#e1e3e7}.ht .barca .gris{color:#5b616b}
.ht .tour{border-bottom-color:#e6e7ea}.ht .tour>u{border-radius:4px 4px 0 0}.ht .tour>s,.ht .leg i.t{border-top:1px dashed #7d838d}
.ht .cols b{font-weight:600}.ht .sal .v{font-weight:500;color:#5b616b}
.ht .jours .pile{gap:0}.ht .jours .pile u:first-child{border-radius:4px 4px 0 0}.ht .jours .pile u{border-radius:0}.ht .jours .ff,.ht .cats .ff{opacity:.82}
.ht .jours .v{color:#2b2f36;line-height:1.2}.ht .jours .v i{font-weight:600;font-size:8px}.ht .jours b.n{color:#4b515b}
.ht .cat{color:#5b616b}.ht .cat .b b{font-weight:600;color:#2b2f36}.ht .cat em{font-weight:500}.ht .cat .b u{border-radius:2px}
.ht .eq{gap:12px}.ht .eq h5{border:0;font-weight:600;color:#727883}.ht .l{color:#5b616b;line-height:1.5}.ht .l b{font-weight:500;color:#2b2f36}.ht .l.tot{border-top-color:#e6e7ea;color:#2b2f36}.ht .l.tot b{font-weight:700}.ht .l.tot b.ok{color:#3b8561}.ht .l.tot b.ko{color:#bd5148}
.ht .podium h5.ok,.ht .plats h5.ok{color:#3b8561}.ht .podium h5.ko,.ht .plats h5.ko{color:#bd5148}.ht .pod{color:#5b616b;line-height:1.4}.ht .pod b{font-weight:600;color:#2b2f36}.ht .pod span{font-size:6.5px}.ht .podium h5+div{margin-bottom:4px}
.ht .info{background:#f3f2ef;color:#5b616b;border-radius:6px;padding:3px 6px}
#hebdo-vue .loupe{position:absolute;inset:0;background:rgba(31,41,55,.55);z-index:2;cursor:zoom-out}#hebdo-vue .loupe .ht{display:block;padding:0}#hebdo-vue .loupe section{cursor:zoom-out;height:auto}`;

  function tableau(d){
    const ca = d.ca, N = nombre, tete = (t, val, etat) => `<h4><span>${e(t)}</span>${val ? `<b class="${etat}">${signe[etat] || ""}${e(val)}</b>` : ""}</h4>`;
    const maxCa = Math.max(...[ca.objectif, ca.n1, ca.semaine].filter(Boolean).map(N));
    const barreCa = (nom, val, cl) => val ? `<div class="barca">${e(nom)}<i><u class="${cl}" style="width:${pc(N(val), maxCa)}">${e(val)}</u></i></div>` : "";
    // deux colonnes (midi / soir, doubles / eau) : barre, trait d'objectif, valeur au-dessus
    const duo = (b, parPart) => {
      const cible = p => { const m = p.note.match(/^objectif ([\d,]+) %$/); return m ? N(m[1]) : (p.cible || 0) * N(p.val); };
      const max = Math.max(...b.parts.map(p => Math.max(N(p.val), cible(p)))) * 1.02;
      return `<div class="cols">${b.parts.map((p, i) => `<div><b class="v ${p.etat}">${e(p.val)}</b><div class="tour"><u class="${p.etat ? "f" + p.etat : i ? "ff" : "fc"}" style="width:62%;height:${pc(N(p.val), max)}"></u>${cible(p) ? `<s style="bottom:${pc(cible(p), max)}"></s>` : ""}</div><b>${e(p.nom)}</b><small>${e(p.note)}</small></div>`).join("")}</div>`;
    };
    const sal = d.salaires, maxS = Math.max(N(sal.max) || 0, ...sal.jours.map(j => N(j.v)));
    const maxJ = Math.max(...d.jours.flatMap(j => [j.ca, j.obj, j.n1].filter(Boolean).map(N))) * 1.3;   // place pour les montants au-dessus des barres
    const midi = d.jours.some(j => j.midi != null), anJ = d.anJours;
    const cats = d.cats ? d.cats.lignes : [], anC = d.cats && d.cats.an, avant = c => Math.max(0, N(c.pct) - (N(c.ecart) || 0));
    const maxC = Math.max(1, ...cats.flatMap(c => [N(c.pct), anC ? avant(c) : 0]));
    const pod = (t, l, cl, f) => l.length ? `<h5 class="${cl}">${t}</h5><div>${l.map(x => { const m = x.match(/^(.*?)( : | pour |, )(.*)$/); return `<div class="pod"><span class="${cl}">${f}</span> ${m ? `<b>${e(m[1])}</b>${e(m[2] + m[3])}` : e(x)}</div>`; }).join("")}</div>` : "";
    const plats = (t, l, cl) => `<div><h5 class="${cl}">${t}</h5>${l.map(([n, q], i) => `<div class="l"><span>${i + 1}. ${e(n)}</span><b class="${cl}">${e(q)}</b></div>`).join("")}</div>`;
    return `<section class="k">${tete("Chiffre d'affaires", ca.val, ca.etat)}<p>${e(ca.note)}${ca.vs ? ` <b class="${/: \+/.test(ca.vs) ? "ok" : /: [−-]/.test(ca.vs) ? "ko" : ""}">${e(ca.vs)}</b>` : ""}</p>
      ${barreCa("Objectif semaine", ca.objectif, "vise")}${barreCa("Même semaine " + (ca.an || ""), ca.n1, "gris")}${barreCa("Cette semaine", ca.semaine, ca.etat ? "f" + ca.etat : "ff")}</section>
    <section class="k">${tete("Couvert moyen", d.couvert.val, d.couvert.etat)}<p>${e(d.couvert.note)}</p>${duo(d.couvert)}</section>
    ${d.doubles ? `<section class="k">${tete("Doubles et eau", d.doubles.val, d.doubles.etat)}<p>${e(d.doubles.note)}</p>${duo(d.doubles)}</section>` : ""}
    <section class="k">${tete("Salaires / CA", sal.val, sal.etat)}<p>${e(sal.note)}</p><div class="cols sal" style="gap:1.5px">${sal.jours.map(j => `<div><b class="v">${e(j.v)}</b><div class="tour"><u class="${N(j.v) <= N(sal.max) ? "fok" : "fko"}" style="width:88%;height:${pc(N(j.v), maxS)}"></u><s style="bottom:${pc(N(sal.max), maxS)}"></s></div>${e(j.j[0])}</div>`).join("")}</div><p style="text-align:right">- - - ${e(sal.max)} max · en %</p></section>
    <section class="jours">${tete("Chiffre d'affaires jour par jour")}<div class="leg">${midi ? `<span><i class="fc"></i>Midi (avant 16h)</span><span><i class="ff"></i>Soir</span>` : `<span><i class="ff"></i>CA du jour</span>`}<span><i class="t"></i> Objectif du jour</span>${anJ ? `<span><i class="fg"></i>Même jour ${e(anJ)}</span>` : ""}</div>
      <div class="cols">${d.jours.map(j => { const v = N(j.ca), m = j.midi || 0, haut = Math.max(v, N(j.obj) || 0, N(j.n1) || 0); return `<div><div class="tour">${anJ ? `<u class="n1 fg" style="height:${pc(N(j.n1), maxJ)}"></u>` : ""}<div class="pile" style="height:100%"><u class="ff" style="height:${pc(v * (1 - m), maxJ)}"></u>${m ? `<u class="fc" style="height:${pc(v * m, maxJ)}"></u>` : ""}</div>${j.obj ? `<s style="bottom:${pc(N(j.obj), maxJ)}"></s>` : ""}<b class="v ${j.etat}" style="bottom:calc(${pc(haut, maxJ)} + 3px)">${e(j.ca)}<br><i class="${j.etat}">${e(j.ecart)}</i></b></div>
        <b class="n">${e(j.nom)}</b>${j.obj ? `<small>obj. ${e(j.obj)}</small>` : ""}${j.n1 ? `<small>N-1 ${e(j.n1)}</small>` : ""}<small>${j.ciel} ${e(j.meteo || "météo —").replace(" à ", "→")}</small></div>`; }).join("")}</div></section>
    ${d.cats ? `<section class="cats">${tete("Part du CA par catégorie")}<p>${e(d.cats.note)}</p>${anC ? `<div class="leg"><span><i class="fg"></i>Même sem. ${e(anC)}</span><span><i class="ff"></i>Cette semaine</span></div>` : ""}
      ${cats.map(c => `<div class="cat${anC ? "" : " sans"}"><span>${e(c.nom)}</span><span class="b"><i style="width:${(Math.max(N(c.pct), anC ? avant(c) : 0) / maxC * 72).toFixed(1)}%">${anC ? `<u class="fg" style="width:${pc(avant(c), Math.max(N(c.pct), avant(c)))}"></u>` : ""}<u class="ff" style="width:${pc(N(c.pct), Math.max(N(c.pct), anC ? avant(c) : 0))}"></u></i><b>${e(c.pct)}</b></span>${anC ? `<em class="${sens(c.ecart)}">${e(c.ecart)}</em>` : ""}</div>`).join("")}</section>` : ""}
    ${d.banque ? `<section class="banque">${tete("Banque d'heures", d.banque.total, "").replace("<b class=\"\">", `<b class="${sens(d.banque.total)}">`)}<div class="eq">${d.banque.equipes.map(q => `<div><h5>${e(q.nom)}</h5>${q.gens.map(([n, h]) => `<div class="l"><span>${e(n)}</span><b class="${sens(h)}">${e(h)}</b></div>`).join("")}<div class="l tot"><span>Total</span><b class="${sens(q.total)}">${e(q.total)}</b></div></div>`).join("")}</div>${d.info ? `<p class="info">ℹ ${e(d.info)}</p>` : ""}</section>` : ""}
    <section class="podium">${pod("Top 3", d.top, "ok", "▲")}${pod("Flop 3", d.flop, "ko", "▼")}</section>
    ${d.plats ? `<section class="plats">${tete("Plats de la semaine")}<p>${e(d.plats.note)}</p><div class="eq">${plats("▲ Les plus vendus", d.plats.plus, "ok")}${plats("▼ Les moins vendus", d.plats.moins, "ko")}</div>${d.plats.autres ? `<p style="text-align:right">${e(d.plats.autres)}</p>` : ""}</section>` : ""}
    ${d.presences ? `<section class="pres"><p><b style="color:#a8703a;font-weight:600">${e(d.presences.titre)}</b> ${e(d.presences.texte)}</p></section>` : ""}`;
  }

  /* Plus petite largeur de travail qui fait tout tenir dans l'écran, puis mise à l'échelle : le texte reste le plus gros possible */
  function ajuster(zone, t){
    const L = zone.clientWidth, H = zone.clientHeight; if (!L || !H) return;
    const large = L > H * 1.15;
    t.classList.toggle("large", large); t.style.removeProperty("--hj"); t.style.removeProperty("--hk"); t.style.height = "auto";
    let bas = large ? 640 : 370, haut = large ? 2400 : 1400;
    const tient = w => { t.style.width = w + "px"; return t.offsetHeight * L / w <= H; };
    while (haut - bas > 4) { const m = (bas + haut) / 2; if (tient(m)) haut = m; else bas = m; }
    tient(haut);
    const k = L / haut, reste = H / k - t.offsetHeight;
    if (reste > 1) { t.style.setProperty("--hj", 84 + reste * (large ? 0 : 1) + "px"); if (large) t.style.height = H / k + "px"; }
    t.style.transform = `scale(${k})`;
  }
  let fermerVue = null;
  function fermer(){ if (fermerVue) { fermerVue(); fermerVue = null; } }
  /* o = {retour, pdf} : actions des deux boutons */
  function montrer(d, o){
    fermer();
    if (!document.getElementById("hebdo-css")) { const s = document.createElement("style"); s.id = "hebdo-css"; s.textContent = CSS; document.head.appendChild(s); }
    const v = document.createElement("div"); v.id = "hebdo-vue";
    const [fond, titre, date] = d.teintes || [];
    Object.entries({fond: fond || "31,41,55", titre: titre || "255,255,255", date: date || "255,255,255", clair: d.clair || "160,170,185", fonce: d.fonce || fond || "31,41,55"}).forEach(([n, c]) => v.style.setProperty("--" + n, c));
    v.innerHTML = `<div class="hv-tete"><button type="button" data-r aria-label="Retour">←</button><div><b>${e(d.titre)}</b><span>${e(d.periode)}</span></div><button type="button" data-p>PDF</button></div>
      ${d.inconnues.length ? `<div class="alerte">⚠️ Une partie de cette fiche n'a pas été reconnue : le PDF fait foi.</div>` : ""}<div class="zone"><div class="ht${d.doubles ? "" : " trois"}">${tableau(d)}</div></div>`;
    document.body.appendChild(v);
    const zone = v.querySelector(".zone"), t = v.querySelector(".ht"), refaire = () => { const l = v.querySelector(".loupe"); if (l) l.remove(); ajuster(zone, t); };
    const avant = document.documentElement.style.overflow; document.documentElement.style.overflow = "hidden";
    ajuster(zone, t); addEventListener("resize", refaire);
    v.querySelector("[data-r]").addEventListener("click", o.retour); v.querySelector("[data-p]").addEventListener("click", ev => o.pdf(ev.currentTarget));
    // toucher une case l'agrandit, toucher encore la referme
    t.addEventListener("click", ev => {
      const s = ev.target.closest("section"); if (!s) return;
      const l = document.createElement("div"), w = s.offsetWidth, h = s.offsetHeight, k = Math.min(zone.clientWidth * .96 / w, zone.clientHeight * .96 / h);
      l.className = "loupe"; l.innerHTML = `<div class="${t.className}" style="width:${w}px;--hj:${t.style.getPropertyValue("--hj") || "84px"};left:${(zone.clientWidth - w * k) / 2}px;top:${(zone.clientHeight - h * k) / 2}px;transform:scale(${k})"></div>`;
      const c = s.cloneNode(true); c.style.height = h + "px"; l.firstChild.appendChild(c); l.addEventListener("click", () => l.remove()); zone.appendChild(l);
    });
    fermerVue = () => { removeEventListener("resize", refaire); document.documentElement.style.overflow = avant; v.remove(); };
  }
  return {VERSION, lire, montrer, fermer};
})();
