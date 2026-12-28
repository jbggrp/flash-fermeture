/* ---------- Point hebdo : PDF de la fiche « Point hebdo » ---------- */
function semaineParDefaut(){
  // lundi ou mardi : la semaine écoulée ; sinon la semaine en cours (du lundi au dimanche)
  const d = new Date(dateParDefaut() + "T12:00"), j = (d.getDay() + 6) % 7;
  const debut = new Date(d); debut.setDate(d.getDate() - j - (j <= 1 ? 7 : 0));
  const fin = new Date(debut); fin.setDate(debut.getDate() + 6);
  const iso = x => `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`;
  return {debut: iso(debut), fin: iso(fin)};
}
// « du 30 novembre au 6 décembre 2026 » (anciennes fiches : texte libre « semaine »)
function periode(x){
  if (!x.debut || !x.fin) return x.semaine || "";
  const d = new Date(x.debut + "T12:00"), f = new Date(x.fin + "T12:00");
  const o = {day:"numeric", month:"long"}; if (d.getFullYear() !== f.getFullYear()) o.year = "numeric";
  return `du ${d.toLocaleDateString("fr-FR", o)} au ${f.toLocaleDateString("fr-FR", {day:"numeric", month:"long", year:"numeric"})}`;
}
function chargerScript(src){
  return new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
}
/* Une fiche par semaine dans l'historique (23/12/2026). Avant, sans appui sur « Nouvelle fiche », la fiche de la semaine
   d'avant était reprise avec le même identifiant : l'enregistrement écrasait la précédente.
   v.enregistre = {jour, debut, fin} du dernier PDF créé ; v.suivi = brouillon créé depuis cette règle. */
const nouvelIdHebdo = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);
function preparerHebdo(){
  if (v.enregistre && v.enregistre.jour !== dateParDefaut())   // PDF déjà créé un autre jour : fiche vide pour la nouvelle semaine
    v = brouillons.hebdo = {restaurant: v.restaurant, manager: v.manager};
  else if (v.fiche && !v.suivi){   // brouillon d'avant cette règle : contenu gardé, mais nouvelle ligne et dates à jour
    v.fiche = nouvelIdHebdo();
    const s = semaineParDefaut();
    if (v.fin && v.fin < s.debut) Object.assign(v, s);
  }
  v.suivi = 1;
}
let pdfHebdo = null;
async function creerPdfHebdo(){
  const st = $("#statut");
  st.hidden = false; st.className = "statut"; st.textContent = "⏳ Création du PDF…";
  try {
    if (!window.jspdf) await chargerScript("lib/jspdf.umd.min.js");
    if (!window.jspdf.jsPDF.API.autoTable) await chargerScript("lib/jspdf.plugin.autotable.min.js");
    const k = apo(v) && cumulHebdo(v);   // CA cumulé figé dans la fiche (l'historique siège refait le PDF avec ces chiffres)
    if (k) Object.assign(v, {cumul_au: k.au, ca_cumul: k.ca ?? "", obj_cumul: k.obj ?? ""});
    if (accesEstime() && !repEstime(v.restaurant)) await chargerEstime(v.restaurant).catch(() => {});
    const ref = referencesHebdo(v); if (ref) v.references = ref; else delete v.references;   // figé aussi
    const blob = dessinerHebdo(v);
    const nom = nomPdf(v);
    pdfHebdo = new File([blob], nom, {type: "application/pdf"});
    const a = $("#pdf-telecharger");
    if (a.href && a.href.startsWith("blob:")) URL.revokeObjectURL(a.href);
    a.href = URL.createObjectURL(blob); a.download = nom; a.hidden = false;
    let partage = false; try { partage = !!(navigator.canShare && navigator.canShare({files:[pdfHebdo]})); } catch(e) {}
    $("#pdf-partager").hidden = !partage;
    st.className = "statut ok"; st.textContent = "✅ PDF prêt : partage-le ou télécharge-le pour le point hebdo.";
  } catch(e) {
    st.className = "statut ko"; st.textContent = "⚠️ Le PDF n'a pas pu être créé (connexion ?). Réessaie.";
    return;
  }
  enregistrerHebdo(st);
}
function nomPdf(x){
  return `Point hebdo - ${x.restaurant} - ${periode(x)}.pdf`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7E]/g, "").replace(/[\\/:*?"<>|]/g, "-");
}
/* Garde une copie de la fiche dans l'historique dès que le PDF est créé, sans autre bouton.
   La fiche attend sur l'appareil tant que le script n'a pas répondu : appli fermée ou réseau coupé, elle repart à l'ouverture suivante. */
const KEY_ATTENTE = KEY + "-hebdo-attente";
const lireAttente = () => { try { return JSON.parse(localStorage.getItem(KEY_ATTENTE)) || []; } catch(e) { return []; } };
const garderAttente = l => { try { localStorage.setItem(KEY_ATTENTE, JSON.stringify(l)); } catch(e) {} };
function envoyerHebdo(f){
  return fetch(CONFIG.urlGroupes, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"},
      body: JSON.stringify({action:"hebdo", base: CONFIG.baseDemandes || undefined, code: session ? session.c : "", ...f})})
    .then(r => r.json()).then(r => {
      if (!r.ok) throw new Error(r.erreur || "refus");
      garderAttente(lireAttente().filter(x => JSON.stringify(x) !== JSON.stringify(f)));   // une version plus récente reste en attente
      return r;
    });
}
let renvoiHebdo = false;
async function renvoyerHebdos(){
  if (renvoiHebdo || !session || !CONFIG.urlGroupes) return;
  renvoiHebdo = true;
  for (const f of lireAttente()) if (!verrouille() || f.restaurant === session.resto) await envoyerHebdo(f).catch(() => {});
  renvoiHebdo = false;
}
function enregistrerHebdo(st){
  if (v.enregistre && (v.enregistre.debut !== v.debut || v.enregistre.fin !== v.fin)) v.fiche = nouvelIdHebdo();   // autre semaine = autre ligne
  v.enregistre = {jour: dateParDefaut(), debut: v.debut, fin: v.fin}; sauver();
  const ligne = document.createElement("div"); ligne.className = "histo-etat"; ligne.textContent = "⏳ Enregistrement dans l'historique…";
  st.appendChild(ligne);
  if (!CONFIG.urlGroupes){ ligne.textContent = "🧪 Simulation : la fiche serait gardée dans l'historique."; return; }
  const donnees = {...v}; ["date", "suivi", "enregistre"].forEach(k => delete donnees[k]);
  const f = {restaurant: v.restaurant, manager: v.manager, debut: v.debut, fin: v.fin, fiche: v.fiche, donnees};
  garderAttente([...lireAttente().filter(x => x.fiche !== f.fiche), f]);
  envoyerHebdo(f).then(r => {
      ligne.textContent = r.maj ? "🗂️ Fiche mise à jour dans l'historique." : "🗂️ Fiche gardée dans l'historique.";
    }).catch(e => {
      ligne.textContent = e.message === "code" ? "⚠️ Code refusé : fiche pas gardée dans l'historique. " : "⚠️ Fiche pas encore gardée dans l'historique (connexion ?) : nouvel essai automatique à la prochaine ouverture. ";
      const b = document.createElement("button"); b.className = "btn sec"; b.style.marginTop = "8px"; b.textContent = "Réessayer";
      b.onclick = () => { ligne.remove(); enregistrerHebdo(st); }; ligne.appendChild(b);
    });
}
$("#pdf-partager").addEventListener("click", async () => {
  try { await navigator.share({files:[pdfHebdo], title: pdfHebdo.name}); } catch(e) {}
});

function dessinerHebdo(v, quand){
  const {jsPDF} = window.jspdf, doc = new jsPDF({unit:"mm", format:"a4"});
  const W = 210, M = 11, L = W - 2*M, BAS = 290;
  const hex = h => [1,3,5].map(i => parseInt(h.slice(i, i+2), 16));
  const C = hex(couleur(v.restaurant)), OR = [232,163,61], GRIS = [110,110,115], ENCRE = [25,25,28];
  // jsPDF (polices standard) : on garde les caractères latins, on enlève les emojis
  const t = x => String(x ?? "").replace(/[^\x09\x0A\x20-\x7E\xA0-\xFFŒœŠšŸŽž–—‘’“”•…€]/g, "").replace(/ {2,}/g, " ").trim();
  const choix = x => x && typeof x === "object" ? x : {r:"", d:""};
  const dateC = s => s ? new Date(s + "T12:00").toLocaleDateString("fr-FR", {day:"2-digit", month:"2-digit"}) : "";
  let y = M;
  const place = h => { if (y + h > BAS){ doc.addPage(); y = M; } };

  // Titre
  doc.setFillColor(...C); doc.rect(M, y, L, 11, "F");
  doc.setTextColor(255); doc.setFont("helvetica", "bold"); doc.setFontSize(16);
  doc.text("POINT HEBDO", M + 4, y + 7.6);
  const lt = doc.getTextWidth("DÉBRIEF HEBDO");
  doc.setTextColor(...OR); doc.text(" · " + t(v.restaurant).toUpperCase(), M + 4 + lt, y + 7.6);
  // L'Apostrophe : CA cumulé du mois et objectif cumulé, à droite dans le bandeau (Léo 8/12 ; ne prend pas de place en hauteur)
  if (v.cumul_au){
    const e = String(v.ca_cumul) !== "" && String(v.obj_cumul) !== "" ? +v.ca_cumul - +v.obj_cumul : null;
    const au = new Date(v.cumul_au + "T12:00").toLocaleDateString("fr-FR", {day:"numeric", month:"long"});
    const mt = x => String(x) === "" ? "—" : t(eur(x));
    doc.setFontSize(8.5); doc.setTextColor(255); doc.setFont("helvetica", "bold");
    doc.text(`CA cumulé du mois TTC au ${au} : ${mt(v.ca_cumul)}`, M + L - 3, y + 4.6, {align: "right"});
    doc.setFont("helvetica", "normal");
    doc.text(`Objectif : ${mt(v.obj_cumul)}${e === null ? "" : "   Écart : " + t(signe(e).replace("−", "-")) + " €"}`, M + L - 3, y + 8.6, {align: "right"});
  }
  y += 16;
  doc.setTextColor(...ENCRE); doc.setFontSize(9.5);
  doc.setFont("helvetica", "bold"); doc.text("Dates :", M, y); doc.setFont("helvetica", "normal"); doc.text(t(periode(v)), M + 13, y);
  doc.setFont("helvetica", "bold"); doc.text("Prénom :", M + 100, y); doc.setFont("helvetica", "normal"); doc.text(t(v.manager), M + 116, y);
  y += 2; doc.setDrawColor(...OR); doc.setLineWidth(0.5); doc.line(M, y, M + L, y); y += 4.5;
  doc.setFontSize(7.5); doc.setFont("helvetica", "bold"); doc.setTextColor(...OR); doc.text("RÈGLES", M, y);
  doc.setFont("helvetica", "normal"); doc.setTextColor(...GRIS);
  doc.text("20-30 min max • Le directeur anime • On parle de ce qui compte, pas de la routine • Récap envoyé le jour même", M + 12, y);
  y += 6;
  doc.setFontSize(9.5); doc.setTextColor(...ENCRE); doc.setFont("helvetica", "bold");
  doc.text("Produit à pousser cette semaine (eau, apéritif, champagne…) :", M, y);
  doc.setFont("helvetica", "normal"); doc.text(t(v.produit), M + 103, y, {maxWidth: L - 103});
  y += 2; doc.setDrawColor(200); doc.setLineWidth(0.2); doc.line(M, y, M + L, y); y += 4.5;

  const serre = !!v.references;   // tableau des CA en plus (accès personnels et siège) : lignes un peu plus serrées pour tenir sur 1 page
  const titre = (n, txt, aide) => {
    place(14);
    doc.setFillColor(...OR); doc.rect(M, y - 4, 1.4, 5.5, "F");
    doc.setFillColor(242, 241, 238); doc.rect(M + 1.4, y - 4, L - 1.4, 5.5, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(...C);
    const lab = `${n}.  ${txt}`, larg = doc.getTextWidth(lab); doc.text(lab, M + 4, y);
    if (aide){ doc.setFont("helvetica", "italic"); doc.setFontSize(7.5); doc.setTextColor(...GRIS); doc.text(aide, M + 7 + larg, y); }
    y += serre ? 2.4 : 4;
  };
  // lignes à imprimer : celles qui sont remplies, et au moins « min » (pour que la fiche tienne sur 1 page)
  const lignes = (ns, cles, min) => {
    const pleines = ns.filter(n => [].concat(cles(n)).some(k => String(v[k] ?? "").trim()));
    let vides = Math.max(0, min - pleines.length);
    return ns.filter(n => pleines.includes(n) || vides-- > 0);
  };
  const tableau = opts => {
    doc.autoTable(Object.assign({startY: y, margin: {left: M, right: M}, theme: "grid",
      styles: {font: "helvetica", fontSize: 8.5, textColor: ENCRE, lineColor: [200,200,200], lineWidth: 0.2, cellPadding: 1.2, valign: "middle"},
      headStyles: {fillColor: C, textColor: 255, fontStyle: "bold", fontSize: 8, minCellHeight: 0, cellPadding: 1.2}}, opts));
    y = doc.lastAutoTable.finalY + (serre ? 4.4 : 5.5);
  };
  // case à cocher dessinée (les polices standard n'ont pas ☐)
  const cases = (cell, opts, sel) => {
    let x = cell.x + 2; const yy = cell.y + cell.height / 2;
    doc.setFontSize(8.5); doc.setFont("helvetica", "normal"); doc.setTextColor(...ENCRE); doc.setDrawColor(...ENCRE); doc.setLineWidth(0.25);
    opts.forEach(o => {
      doc.rect(x, yy - 1.6, 3, 3);
      if (o === sel){ doc.setLineWidth(0.5); doc.line(x + 0.5, yy - 1.1, x + 2.5, yy + 0.9); doc.line(x + 2.5, yy - 1.1, x + 0.5, yy + 0.9); doc.setLineWidth(0.25); }
      doc.text(o, x + 4.2, yy + 1); x += 6 + doc.getTextWidth(o) + 2;
    });
  };
  const ligneChoix = (lab, aide, id, opts) => { const c = choix(v[id]); return [{content: lab + "\n" + aide, raw2: {lab, aide}}, {content: "", cases: {opts, sel: c.r}}, t(c.r === opts[1] ? c.d : "")]; };
  const dessinCellule = d => {
    if (d.section !== "body") return;
    const r = d.cell.raw;
    if (r && r.cases){ cases(d.cell, r.cases.opts, r.cases.sel); }
    if (r && r.raw2){   // libellé en gras + aide en gris italique
      const c = d.cell; doc.setFillColor(255); doc.rect(c.x + 0.2, c.y + 0.2, c.width - 0.4, c.height - 0.4, "F");
      doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(...ENCRE); doc.text(r.raw2.lab, c.x + 1.6, c.y + c.height/2 - 0.6);
      doc.setFont("helvetica", "italic"); doc.setFontSize(7); doc.setTextColor(...GRIS); doc.text(r.raw2.aide, c.x + 1.6, c.y + c.height/2 + 2.6);
    }
  };

  // 1. Faits marquants
  titre(1, "LES 3 FAITS MARQUANTS", "Bonne ou mauvaise nouvelle, événement, visite…");
  y += serre ? 2.6 : 1.5; doc.setFontSize(9); doc.setTextColor(...ENCRE);
  [v.fait1, v.fait2, v.fait3].forEach((f, i) => {
    const lignes = doc.splitTextToSize(t(f), L - 8); place(5 * lignes.length + 2);
    doc.setFont("helvetica", "bold"); doc.text(`${i + 1}.`, M, y); doc.setFont("helvetica", "normal"); doc.text(lignes, M + 6, y);
    y += 4.2 * lignes.length; doc.setDrawColor(200); doc.line(M, y - 2.4, M + L, y - 2.4); y += 1.6;
  });
  y += 2.5;

  // 2. Équipe & clients
  titre(2, "L'ÉQUIPE & LES CLIENTS");
  tableau({head: [["Sujet", "", "Si à signaler : quoi ?"]],
    body: [
      ligneChoix("Planning & présence", "absences, retards, arrêts…", "planning", ["RAS", "À signaler"]),
      ligneChoix("Ambiance & motivation", "tensions, bonnes initiatives", "ambiance", ["RAS", "À signaler"]),
      ligneChoix("Qualité & retours clients", "plats, attente, service", "qualite", ["RAS", "À signaler"]),
      [{content: "x\nx", raw2: {lab: "Formation de la semaine", aide: "vente, vins, carte…"}}, "Sujet : " + t(v.form_sujet), "Qui : " + t(v.form_qui)],
      [{content: "x\nx", raw2: {lab: "Serveur(se) de la semaine", aide: "CA, doubles, challenge"}}, "Nom : " + t(v.serv_nom), "Pourquoi : " + t(v.serv_pourquoi)]
    ],
    columnStyles: {0: {cellWidth: 58, minCellHeight: serre ? 6.2 : 7.6, fontSize: 6.5}, 1: {cellWidth: 50}}, didDrawCell: dessinCellule});

  // 3. Opérations & hygiène
  titre(3, "LE RESTAURANT : OPÉRATIONS & HYGIÈNE");
  tableau({head: [["Sujet", "", "Si à signaler : quoi ?"]],
    body: [
      ligneChoix("Avoirs fournisseurs", "non conforme, cassé, refusé…", "avoirs", ["RAS", "À signaler"]),
      ligneChoix("Incidents", "vol, casse, dégât des eaux, blessure…", "incidents", ["RAS", "À signaler"]),
      ligneChoix("Hygiène cuisine (PMS)", "étiquettes, T°, nettoyage", "hygiene", ["OK", "À corriger"]),
      ligneChoix("Propreté salle", "tables, sols, toilettes, terrasse", "proprete", ["OK", "À corriger"])
    ],
    columnStyles: {0: {cellWidth: 58, minCellHeight: serre ? 6.2 : 7.6, fontSize: 6.5}, 1: {cellWidth: 50}}, didDrawCell: dessinCellule});
  y -= 1.5; place(8);
  doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.setTextColor(...ENCRE); doc.text("Point hygiène à surveiller cette semaine :", M, y);
  doc.setFont("helvetica", "normal"); doc.text(doc.splitTextToSize(t(v.point_hygiene), L - 66), M + 66, y);
  y += 6;

  // 4. Travaux
  titre(4, "TRAVAUX");
  tableau({head: [["Faits", "En cours", "À prévoir"]], body: [[t(v.trav_faits), t(v.trav_cours), t(v.trav_prevoir)]],
    bodyStyles: {minCellHeight: serre ? 6.5 : 11, valign: "top"}});

  // 5. Plan d'action
  titre(5, "PLAN D'ACTION — le récap à envoyer", "Une ligne = une action, un responsable, une date.");
  tableau({head: [["Quoi ?", "Qui ?", "Pour quand ?", "Fait ?"]],
    body: lignes([1,2,3,4,5], n => `pa${n}_quoi`, 2).map(n => [t(v[`pa${n}_quoi`]), t(v[`pa${n}_qui`]), dateC(v[`pa${n}_quand`]), {content: "", cases: {opts: [""], sel: ""}}]),
    columnStyles: {0: {cellWidth: 94}, 1: {cellWidth: 36}, 2: {cellWidth: 30}, 3: {cellWidth: 22}},
    styles: {font: "helvetica", fontSize: 8.5, textColor: ENCRE, lineColor: [200,200,200], lineWidth: 0.2, cellPadding: 1.2, minCellHeight: serre ? 5.6 : 6.5, valign: "middle"},
    didDrawCell: d => { if (d.section === "body" && d.cell.raw && d.cell.raw.cases){ doc.setDrawColor(...ENCRE); doc.setLineWidth(0.25); doc.rect(d.cell.x + d.cell.width/2 - 1.5, d.cell.y + d.cell.height/2 - 1.5, 3, 3); } }});
  y -= 3;
  tableau({head: [["Analyse CA / MS : pourquoi positif ou négatif ? Actions pour améliorer le CA ou la MS"]], body: [[t(v.analyse)]],
    bodyStyles: {minCellHeight: serre ? 6.5 : 12, valign: "top"}});
  if (v.references){   // L'Apostrophe : réalisé, N-1, estimé siège et estimé directeur, jour par jour (Léo 23/12)
    y -= 3;
    const s = v.references, c = x => x === null ? "—" : t(eur(x));
    tableau({head: [["CA TTC", ...s.jours.map(d => t(new Date(d + "T12:00").toLocaleDateString("fr-FR", {weekday:"short", day:"numeric"}))), "Total"]],
      body: s.lignes.map(l => [{content: l[0], styles: {fontStyle: "bold"}}, ...l[1].map(c), {content: t(totalRef(l[1])), styles: {fontStyle: "bold"}}]),
      styles: {font: "helvetica", fontSize: 7.5, textColor: ENCRE, lineColor: [200,200,200], lineWidth: 0.2, cellPadding: 0.8, halign: "right", valign: "middle"},
      headStyles: {fillColor: C, textColor: 255, fontStyle: "bold", fontSize: 7.5, cellPadding: 0.8, halign: "right"}, columnStyles: {0: {cellWidth: 27, halign: "left"}}});
  }
  // 6. À venir & idées (deux tableaux côte à côte) ; le titre ne reste pas seul en bas de page
  place(serre ? 20 : 32);
  titre(6, "À VENIR & IDÉES", "Dates importantes, événements, groupes, contrôles… / questions et suggestions de l'équipe");
  place(serre ? 17 : 30);
  const y5 = y, demi = (L - 6) / 2;
  doc.autoTable({startY: y5, margin: {left: M, right: M + demi + 6}, theme: "grid", tableWidth: demi,
    styles: {font: "helvetica", fontSize: 8.5, textColor: ENCRE, lineColor: [200,200,200], lineWidth: 0.2, cellPadding: 1.2, minCellHeight: 6.5},
    headStyles: {fillColor: C, textColor: 255, fontStyle: "bold", fontSize: 8}, columnStyles: {0: {cellWidth: 16}},
    head: [["Date", "Quoi ?"]], body: lignes([1,2,3], n => [`av${n}_date`, `av${n}_quoi`], serre ? 1 : 2).map(n => [dateC(v[`av${n}_date`]), t(v[`av${n}_quoi`])])});
  const fin1 = doc.lastAutoTable.finalY;
  doc.autoTable({startY: y5, margin: {left: M + demi + 6, right: M}, theme: "grid", tableWidth: demi,
    styles: {font: "helvetica", fontSize: 8.5, textColor: ENCRE, lineColor: [200,200,200], lineWidth: 0.2, cellPadding: 1.2, minCellHeight: 6.5},
    headStyles: {fillColor: C, textColor: 255, fontStyle: "bold", fontSize: 8},
    head: [["Idées, questions, suggestions"]], body: lignes([1,2,3], n => `idee${n}`, serre ? 1 : 2).map(n => ["– " + t(v[`idee${n}`])])});
  y = Math.max(fin1, doc.lastAutoTable.finalY) + 6;

  y -= 1; place(3);
  const maintenant = quand ? new Date(quand) : new Date(), hh = maintenant.toLocaleTimeString("fr-FR", {hour:"2-digit", minute:"2-digit"}).replace(":", "h");
  doc.setFontSize(9); doc.setFont("helvetica", "bold"); doc.setTextColor(...ENCRE);
  doc.text(`Récap envoyé le ${maintenant.toLocaleDateString("fr-FR", {day:"2-digit", month:"2-digit"})} à ${hh} par : ${t(v.manager)}`, M, y);
  return doc.output("blob");
}

$("#copier").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("#apercu").textContent); $("#copier").textContent = "Copié ✓"; }
  catch(e) { $("#copier").textContent = "Sélectionne le texte au-dessus pour le copier"; }
  setTimeout(() => $("#copier").textContent = "Copier le message", 2500);
});
$("#fermer").addEventListener("click", () => $("#modal").classList.remove("open"));
$("#nouveau").addEventListener("click", () => {
  if (type === "hebdo"){
    brouillons.hebdo = {restaurant: v.restaurant, manager: v.manager}; sauver();
    $("#modal").classList.remove("open"); return ouvrir("hebdo");
  }
  if (estDemande()){
    const t = type;
    brouillons[t] = t === "achat" ? {restaurant: v.restaurant, chef: v.chef} : {restaurant: v.restaurant};
    sauver(); demandeEnCours = null; $("#modal").classList.remove("open");
    return t === "achat" ? ouvrir("achat") : accueil();   // achat : on enchaîne un autre produit, le chef est gardé
  }
  const garder = {restaurant:v.restaurant, manager:v.manager};
  if (avecObjectif()) Object.assign(garder, {objectif:v.objectif, obj_ms:v.obj_ms, obj_cumul:v.obj_cumul});
  if (type === "fermeture") garder.phare = v.phare;
  brouillons[type] = garder; sauver();
  photosOublier(Object.keys(photos)); Object.keys(photos).forEach(k => { URL.revokeObjectURL(photos[k].url); delete photos[k]; });
  envoiEnCours = null;
  $("#modal").classList.remove("open"); ecranRecaps();
});

