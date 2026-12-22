/* Points hebdo du siège au format téléphone.
   hebdoMobile.lire(octets)  : lit le PDF « Bilan de la semaine » et rend ses chiffres (objet simple, gardé dans le cache de l'appareil).
   hebdoMobile.html(d)       : la page à afficher.
   Rien n'est inventé : tout vient du texte du PDF. Seules les hauteurs des barres (part du midi, météo, vert / rouge) sont lues sur le dessin.
   Une ligne du PDF que l'on ne sait pas ranger va dans d.inconnues : la page prévient et renvoie vers le PDF.
   PDF d'un autre modèle : lire() échoue, l'appli propose le PDF. Si le modèle du PDF change, adapter ranger() et augmenter VERSION. */
window.hebdoMobile = (() => {
  const VERSION = 1;
  const JOURS = {L:"Lun", M:"Mar", J:"Jeu", V:"Ven", S:"Sam", D:"Dim"};
  const VERT = "30,123,69", ROUGE = "180,35,24", SOLEIL = "245,179,1", PLUIE = "59,130,246";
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
          const barre = formes.find(f => f.l > 15 && f.h > 3 && f.x < o.cx && f.x + f.l > o.cx && f.y > o.y - 3 && f.y < o.y + 20 && (f.c === VERT || f.c === ROUGE));
          b.parts.push({val: t, nom: "", note: "", etat: barre ? (barre.c === VERT ? "ok" : "ko") : ""});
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
      const b = formes.filter(f => larg(f) && f.h > .2 && f.x < j.cx && f.x + f.l > j.cx && f.y > yTitre && f.y + f.h < j.yNom && f.c !== "31,41,55").sort((x, y) => y.y - x.y);
      if (b.length === 2) { j.midi = b[0].h / (b[0].h + b[1].h); j.haut = b[0].h + b[1].h; teinteMidi = b[0].c; }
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
      return ranger(lignesDe(texte.items, haut), formesDe(ops, lib.OPS, haut));
    } finally { tache.destroy(); }
  }

  /* ---------- Page ---------- */
  const e = t => String(t == null ? "" : t).replace(/[&<>"']/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c]))
    .replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u00a0").replace(/ (?=[€%:!?])/g, "\u00a0");
  const signe = {ok: "✔ ", ko: "✘ ", "": ""};
  const pc = (x, max) => Math.max(0, Math.min(100, 100 * x / max)).toFixed(1) + "%";
  const carte = (titre, val, etat, corps) => `<section class="card hm"><h2><span>${e(titre)}</span>${val ? `<b class="${etat}">${signe[etat] || ""}${e(val)}</b>` : ""}</h2>${corps}</section>`;
  const sensHeures = h => /^[−-]/.test(h) ? "ko" : /^\+/.test(h) ? "ok" : "";
  function html(d){
    const ca = d.ca, maxCa = Math.max(...[ca.objectif, ca.n1, ca.semaine].filter(Boolean).map(nombre));
    const barreCa = (nom, val, cl) => val ? `<div class="hm-ca"><span>${e(nom)}</span><b>${e(val)}</b><i><u class="${cl}" style="width:${pc(nombre(val), maxCa)}"></u></i></div>` : "";
    const maxJ = Math.max(...d.jours.flatMap(j => [j.ca, j.obj, j.n1].filter(Boolean).map(nombre)));
    const avecMidi = d.jours.some(j => j.midi != null), avecN1 = d.jours.some(j => j.n1);
    const maxS = Math.max(nombre(d.salaires.max) || 0, ...d.salaires.jours.map(j => nombre(j.v)));
    const maxC = d.cats ? Math.max(...d.cats.lignes.flatMap(c => [nombre(c.pct), nombre(c.pct) - (nombre(c.ecart) || 0)])) : 1;
    const podium = (titre, l, cl) => l.length ? `<h3 class="${cl}">${titre}</h3><ul class="hm-pod ${cl}">${l.map(x => { const k = x.indexOf(" : "); return `<li>${k > 0 ? `<b>${e(x.slice(0, k))}</b>${e(x.slice(k))}` : e(x)}</li>`; }).join("")}</ul>` : "";
    const parts = b => `<div class="hm-parts">${b.parts.map(p => `<div><span>${e(p.nom)}</span><b class="${p.etat}">${signe[p.etat]}${e(p.val)}</b><small>${e(p.note)}</small></div>`).join("")}</div>`;
    const plats = (t, l, cl) => `<h3 class="${cl}">${t}</h3><ol class="hm-l">${l.map(([n, q]) => `<li><span>${e(n)}</span><b>${e(q)}</b></li>`).join("")}</ol>`;
    return `${d.inconnues.length ? `<div class="statut ko">⚠️ Une partie de cette fiche n'a pas pu être mise au format téléphone. Le PDF fait foi.</div>` : ""}
    ${carte("Chiffre d'affaires", ca.val, ca.etat, `<p class="hm-n">${e(ca.note)}${ca.vs ? `${ca.note ? " · " : ""}<b class="${/: \+/.test(ca.vs) ? "ok" : /: [−-]/.test(ca.vs) ? "ko" : ""}">${e(ca.vs)}</b>` : ""}</p>
      ${barreCa("Cette semaine", ca.semaine, ca.etat || "c")}${barreCa("Objectif semaine", ca.objectif, "vise")}${barreCa("Même semaine " + (ca.an || ""), ca.n1, "gris")}`)}
    ${d.top.length || d.flop.length ? `<section class="card hm">${podium("Top 3", d.top, "ok")}${podium("Flop 3", d.flop, "ko")}</section>` : ""}
    ${carte("Jour par jour", "", "", `<p class="hm-leg">${avecMidi ? `<span><i class="c clair"></i>Midi (avant 16h)</span><span><i class="c"></i>Soir</span>` : `<span><i class="c"></i>CA du jour</span>`}<span><i class="trait"></i>Objectif</span>${avecN1 ? `<span><i class="gris"></i>${e(d.anJours || "N-1")}</span>` : ""}</p>
      ${d.jours.map(j => { const v = nombre(j.ca), mi = j.midi == null ? 0 : j.midi; return `<div class="hm-j"><div class="hm-j1"><b>${e(j.nom)}</b><span class="hm-m">${j.ciel} ${e(j.meteo)}</span><b class="${j.etat}">${signe[j.etat]}${e(j.ca)}</b><em class="${j.etat}">${e(j.ecart)}</em></div>
        <div class="hm-b"><u class="c clair" style="width:${pc(v * mi, maxJ)}"></u><u class="c" style="width:${pc(v * (1 - mi), maxJ)}"></u>${j.obj ? `<s style="left:${pc(nombre(j.obj), maxJ)}"></s>` : ""}</div>${j.n1 ? `<div class="hm-b fin"><u class="gris" style="width:${pc(nombre(j.n1), maxJ)}"></u></div>` : ""}
        <small>${j.obj ? "Objectif " + e(j.obj) : ""}${j.n1 ? ` · ${e(d.anJours || "N-1")} : ${e(j.n1)}` : ""}</small></div>`; }).join("")}`)}
    ${carte("Salaires / CA", d.salaires.val, d.salaires.etat, `<p class="hm-n">${e(d.salaires.note)}${d.salaires.max ? ` · maximum <b>${e(d.salaires.max)}</b>` : ""}</p>
      <div class="hm-s">${d.salaires.jours.map(j => { const x = nombre(j.v), ok = x <= nombre(d.salaires.max); return `<div><b>${e(j.v)}</b><i><u class="${ok ? "ok" : "ko"}" style="height:${pc(x, maxS)}"></u></i><span>${e(j.j)}</span></div>`; }).join("")}${d.salaires.max ? `<s style="bottom:calc(22px + 120px * ${(nombre(d.salaires.max) / maxS).toFixed(4)})"></s>` : ""}</div><p class="hm-n" style="margin:8px 0 0">En % du CA HT · pointillés = maximum</p>`)}
    ${carte("Couvert moyen", d.couvert.val, d.couvert.etat, `<p class="hm-n">${e(d.couvert.note)}</p>${parts(d.couvert)}`)}
    ${d.doubles ? carte("Doubles et eau", d.doubles.val, d.doubles.etat, `<p class="hm-n">${e(d.doubles.note)}</p>${parts(d.doubles)}`) : ""}
    ${d.cats ? carte("Part du CA par catégorie", "", "", `<p class="hm-n">${e(d.cats.note)}</p>${d.cats.lignes.map(c => { const x = nombre(c.pct), n = c.ecart ? x - (nombre(c.ecart) || 0) : null; return `<div class="hm-c"><span>${e(c.nom)}</span><b>${e(c.pct)}</b>${d.cats.an ? `<em class="${/^\+/.test(c.ecart) ? "ok" : /^[−-]/.test(c.ecart) ? "ko" : ""}">${e(c.ecart)}</em>` : ""}<div class="hm-b fin"><u class="c" style="width:${pc(x, maxC)}"></u>${n != null ? `<s style="left:${pc(n, maxC)}"></s>` : ""}</div></div>`; }).join("")}${d.cats.an ? `<p class="hm-n" style="margin:10px 0 0">Trait = même semaine ${e(d.cats.an)}</p>` : ""}`) : ""}
    ${d.plats ? carte("Plats de la semaine", "", "", `<p class="hm-n">${e(d.plats.note)}</p>${plats("▲ Les plus vendus", d.plats.plus, "ok")}${plats("▼ Les moins vendus", d.plats.moins, "ko")}${d.plats.autres ? `<p class="hm-n" style="margin:6px 0 0">${e(d.plats.autres)}</p>` : ""}`) : ""}
    ${d.banque ? carte("Banque d'heures", d.banque.total, "heures " + sensHeures(d.banque.total), `${d.banque.equipes.map(q => `<details><summary><span>${e(q.nom)}</span><b class="${sensHeures(q.total)}">${e(q.total)}</b></summary><ul class="hm-l">${q.gens.map(([n, h]) => `<li><span>${e(n)}</span><b class="${sensHeures(h)}">${e(h)}</b></li>`).join("")}</ul></details>`).join("")}${d.info ? `<p class="hm-info">ℹ️ ${e(d.info)}</p>` : ""}`) : ""}
    ${d.presences ? carte(d.presences.titre, "", "", `<p class="hm-t">${e(d.presences.texte)}</p>`) : ""}
    <p class="hm-notes">${e(d.notes.join(" "))}</p>`;
  }
  return {VERSION, lire, html};
})();
