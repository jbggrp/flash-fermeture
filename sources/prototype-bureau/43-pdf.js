/* ---------- PDF : envoi WhatsApp / téléchargement ---------- */
function nomFichier(){ return ("Fiche " + cible.nom + " " + libelleMois(mois)).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9 _-]/g, "").trim().replace(/\s+/g, "_") + ".pdf"; }
function fichierPdf(){ return new File([creerPdf().output("blob")], nomFichier(), {type: "application/pdf"}); }
function telecharger(f){ const u = URL.createObjectURL(f), a = document.createElement("a"); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
async function envoyerPdf(){
  const f = fichierPdf(), texte = `Fiche mensuelle de ${cible.nom} – ${libelleMois(mois)}`, info = $("#pdf-info");
  try {
    if (navigator.canShare && navigator.canShare({files: [f]})) { await navigator.share({files: [f], title: f.name, text: texte}); return; }
  } catch(e) { if (e.name === "AbortError") return; }
  // Ordinateur sans partage : on télécharge le PDF et on ouvre WhatsApp, il reste à joindre le fichier
  telecharger(f);
  window.open("https://wa.me/?text=" + encodeURIComponent(texte), "_blank");
  info.hidden = false; info.textContent = `Le PDF « ${f.name} » est téléchargé. Dans WhatsApp, choisis la conversation puis joins-le avec le trombone 📎.`;
}

function creerPdf(){
  const { jsPDF } = window.jspdf, doc = new jsPDF({unit: "mm", format: "a4"});
  const W = 210, M = 15, L = W - 2*M, A = fiche.apprenti, T = fiche.tuteur, titre = titreFiche(cible.fiche);
  const nettoie = s => String(s ?? "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/ | /g, " ");
  let y = 0;
  const pied = () => { const n = doc.getNumberOfPages(); for (let i = 1; i <= n; i++){ doc.setPage(i); doc.setFont("helvetica","normal"); doc.setFontSize(8); doc.setTextColor(120);
    doc.text(nettoie(`Groupe JBG — ${nomFiche(cible.fiche)} ${titre} — Page ${i} / ${n}`), W/2, 290, {align: "center"}); } };
  const place = h => { if (y + h > 280){ doc.addPage(); y = 18; } };
  const texte = (t, taille, gras, couleur, ind) => { doc.setFont("helvetica", gras ? "bold" : "normal"); doc.setFontSize(taille); doc.setTextColor(...(couleur || [23,24,26]));
    const l = doc.splitTextToSize(nettoie(t), L - (ind||0)); const h = l.length * taille * 0.42; place(h); doc.text(l, M + (ind||0), y + taille*0.35); y += h; };
  const case_ = (x, yy, coche) => { doc.setDrawColor(90); doc.setLineWidth(0.3); doc.rect(x, yy - 3, 3.4, 3.4); if (coche){ doc.setLineWidth(0.6); doc.line(x+0.6, yy-2.4, x+2.8, yy-0.2); doc.line(x+2.8, yy-2.4, x+0.6, yy-0.2); } };
  doc.setFillColor(29,43,58); doc.rect(0, 0, W, 30, "F");
  doc.setTextColor(255); doc.setFont("helvetica","bold"); doc.setFontSize(9); doc.text("GROUPE JBG — BUREAU", M, 10);
  doc.setFontSize(17); doc.text(nomFiche(cible.fiche), M, 19); doc.setFont("helvetica","normal"); doc.setFontSize(11); doc.text(nettoie(titre), M, 25.5);
  y = 38;
  const info = (lab, val, x, yy) => { doc.setFontSize(9.5); doc.setTextColor(110); doc.setFont("helvetica","normal"); doc.text(lab, x, yy); doc.setTextColor(23); doc.setFont("helvetica","bold"); doc.text(nettoie(val), x, yy + 5); };
  info("Nom et prénom", cible.nom, M, y); info(evaluateur(cible.fiche), T.tuteurNom || "", M + L/2, y);
  info("Mois", libelleMois(mois), M, y + 12); info("Date du point", T.datePoint ? new Date(T.datePoint + "T12:00").toLocaleDateString("fr-FR") : "", M + L/2, y + 12);
  info("Prochain rendez-vous", T.prochainRdv ? new Date(T.prochainRdv + "T12:00").toLocaleDateString("fr-FR") : "", M, y + 24);
  y += 36;
  texte(sal(cible.fiche) ? "Avant le point, le salarié s'auto-évalue sur chaque objectif et écrit son commentaire. Pendant le point, le directeur d'exploitation complète sa partie, puis les deux remplissent ensemble le bilan du mois."
    : "Avant le point de fin de mois, l'apprenti(e) s'auto-évalue sur chaque objectif ; pendant le point, le tuteur complète sa partie. Les chiffres sont fixés par le tuteur en début de mois.", 9, false, [110,110,110]);
  y += 3;
  const objs = objectifs(cible.fiche);
  [["Objectifs communs", objs.filter(o => o.commun)], ["Objectifs métier", objs.filter(o => !o.commun)]].forEach(([titreS, liste]) => {
    place(14); y += 3; texte(titreS, 12.5, true, [29,43,58]); doc.setDrawColor(29,43,58); doc.setLineWidth(0.4); doc.line(M, y + 1, M + L, y + 1); y += 4;
    liste.forEach(o => {
      let t = o.texte; let k = 0; t = t.replace(/___/g, () => ((T.valeurs || {})[o.n] || [])[k++] || "___");
      const n = (T.notes || {})[o.n] || {}, a = (A.auto || {})[o.n];
      doc.setFontSize(10);
      const lignes = doc.splitTextToSize(nettoie(t.charAt(0).toUpperCase() + t.slice(1)), L - 5);
      place(lignes.length * 4.3 + 14 + (n.c ? 5 : 0) + (a ? 4.5 : 0));
      doc.setTextColor(23); doc.setFont("helvetica","bold"); doc.text(nettoie(`${o.n}. ${o.titre}`), M, y + 3.6); y += 5;
      doc.setFont("helvetica","normal"); doc.setTextColor(60); doc.text(lignes, M + 5, y + 3.6); y += lignes.length * 4.3 + 1.5; doc.setTextColor(23);
      const ac = (A.autoCom || {})[o.n];
      if (a || ac){ doc.setFontSize(9); doc.setTextColor(110); const l2 = doc.splitTextToSize(nettoie((sal(cible.fiche) ? "Salarié : " : "Apprenti : ") + (a || "—") + (ac ? " — " + ac : "")), L - 5); place(l2.length * 4); doc.text(l2, M + 5, y + 3); y += l2.length * 4 + 0.5; doc.setTextColor(23); doc.setFontSize(9.5); }
      let x = M + 5; doc.setFont("helvetica","bold"); doc.setFontSize(9.5);
      const qui = sal(cible.fiche) ? "Directeur :" : "Tuteur :"; doc.text(qui, x, y + 3.2); x += doc.getTextWidth(qui) + 3; doc.setFont("helvetica","normal");
      NOTES.forEach(v => { case_(x, y + 3.4, n.r === v); doc.text(v, x + 5, y + 3.2); x += doc.getTextWidth(v) + 12; });
      if (n.c){ const c = doc.splitTextToSize(nettoie("Commentaire : " + n.c), L - (x - M)); doc.setTextColor(70); doc.text(c, x, y + 3.2); y += Math.max(0, (c.length - 1) * 4); doc.setTextColor(23); }
      y += 7;
    });
  });
  place(16); y += 3; texte("Bilan du mois", 12.5, true, [29,43,58]); doc.setDrawColor(29,43,58); doc.line(M, y + 1, M + L, y + 1); y += 4;
  [["Points forts", T.forts], ["Points à améliorer", T.ameliorer], ["Objectifs prioritaires du mois prochain", T.prioritaires],
   ["Besoins d'accompagnement (formation, outils, missions à confier)", [A.besoins, T.besoins].filter(Boolean).join("\n")], ["Commentaire de " + cible.nom, A.commentaire]]
    .forEach(([lab, val]) => { place(12); texte(lab, 10, true); texte(val || "—", 10, false, [50,50,50]); y += 3; });
  place(12); texte("Appréciation globale", 10, true); y += 1.5;
  let x = M; doc.setFont("helvetica","normal"); doc.setFontSize(9.5);
  appreciations(cible.fiche).forEach(v => { case_(x, y + 3.4, T.appreciation === v); doc.text(nettoie(v), x + 5, y + 3.2); x += doc.getTextWidth(nettoie(v)) + 12; });
  y += 10;
  place(48);
  doc.setFont("helvetica","bold"); doc.setFontSize(10); doc.text(nettoie("Signature de " + cible.nom), M, y + 4); doc.text(sal(cible.fiche) ? "Signature du directeur d'exploitation" : "Signature du tuteur", M + L/2 + 4, y + 4);
  const larg = L/2 - 4, haut = Math.min(larg * 120 / 450, 36);
  [[A.signature, M], [T.signature, M + L/2 + 4]].forEach(([img, xx]) => { doc.setDrawColor(200); doc.setLineWidth(0.3); doc.rect(xx, y + 7, larg, haut);
    if (img) doc.addImage(img, img.startsWith("data:image/png") ? "PNG" : "JPEG", xx + 1, y + 8, larg - 2, haut - 2); });
  pied();
  return doc;
}

