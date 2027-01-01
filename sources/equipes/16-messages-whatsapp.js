/* ---------- Messages WhatsApp (v = les réponses, c = les calculs) ---------- */
const L = "━━━━━━━━━━━━━━";
function entete(v, emoji, titre){
  return [`${emoji} *${titre.toUpperCase()} – ${v.restaurant.toUpperCase()}*`, `📆 Date : ${dateLongue(v.date)}`, `👤 Manager : ${v.manager}`];
}
function msgStart(v){
  return [...entete(v, "🚀", "Let's start"),
    ...(v.meteo ? [`🌡️ Météo : ${v.meteo}`] : []), L,
    `🎯 CA TTC du jour : ${eur(v.objectif)}`,
    `🎯 MS du jour (manager) : ${pct(v.obj_ms_jour)}`,
    ...(sansPlafondMs(v) ? [] : [`🎯 MS du mois : ${pct(v.obj_ms)}`])].join("\n");
}
function msgMidi(v){
  return [...entete(v, "☀️", "Avant midi"), L,
    `💰 CA de 7h à 12h TTC : ${eur(v.ca_matin)}`].join("\n");
}
function msg16(v, c){
  return [...entete(v, "🕓", "Flash 16h"), L, `💰 *LE MIDI*`, L,
    `📈 CA midi TTC : ${eur(v.ca_midi)}`,
    `👥 Couverts : ${v.cv_midi}`,
    `🎫 TM TTC : ${eur(v.ticket, 2)}`,
    `🥄 CM TTC : ${eur(v.cm, 2)}`,
    `🚎 Groupes TTC : ${eur(v.grp_ca)} (${v.grp_pax} pax)`,
    ...(apo(v) ? [] : [`🎟️ Go City : ${v.gocity}`]),
    ...(["Les Turbines","La Java"].includes(v.restaurant) ? [`🥡 Vente à emporter : ${v.emp_plats} plats / ${v.emp_desserts} desserts`] : []),
    `💬 Commentaire : ${v.comm16}`
  ].join("\n");
}
function msgFermeture(v, c){
  const ecart = +v.ecart ? `${num(v.ecart)} € (${v.ecart_just})` : "0 €";
  const annul = +v.annul ? `${num(v.annul)} € (${v.annul_just})` : "RAS";
  return [
    `🍽️ *FLASH FERMETURE – ${v.restaurant.toUpperCase()}*`,
    `📆 Date : ${dateLongue(v.date)}`,
    `👤 Manager : ${v.manager}`,
    L, `💰 *CHIFFRES*`, L,
    `📈 CA total TTC : ${eur(c.ca)} (midi ${eur(v.ca_midi)} / soir ${eur(v.ca_soir)})`,
    `🎯 CA TTC : ${eur(v.objectif)} → ${c.ecart >= 0 ? "✅" : "❌"} (écart ${signe(c.ecart)} €)`,
    ...(c.ecart < 0 ? [`❓ Pourquoi : ${v.obj_pourquoi}`] : []),
    ...(apo(v) ? [] : [`📊 CA cumulé du mois TTC : ${eur(v.ca_cumul)} / 🎯 ${eur(v.obj_cumul)} → ${c.ecartCumul >= 0 ? "✅" : "❌"} (écart ${signe(c.ecartCumul)} €)`]),
    `➗ MS : ${pct(v.ms)}`,
    ...(sansPlafondMs(v) ? [] : [`🎯 MS : ${pct(v.obj_ms)}`]),
    ``,
    `👥 Couverts : ${c.cv} (midi ${v.cv_midi} / soir ${v.cv_soir})`,
    `🥄 CM TTC : midi ${eur(v.cm_midi, 2)} / soir ${eur(v.cm_soir, 2)}`,
    `🎫 TM TTC : midi ${eur(v.ticket_midi, 2)} / soir ${eur(v.ticket_soir, 2)}`,
    ``,
    `🚎 Groupes TTC : ${eur(v.grp_ca)} (${v.grp_pax} pax)`,
    ...(apo(v) ? [] : [`🎟️ Go City : ${v.gocity}`]),
    L, `🛒 *VENTES CLÉS*`, L,
    ...ventesDe(v.restaurant).map(it => it.type === "pdj"
      ? `${it.emoji} ${it.label} : ${v.pdj_nb} vendus (${v.pdj_nom})`
      : `${it.emoji} ${it.label} : ${v[it.id]}`),
    L, `📝 *SERVICE*`, L,
    `🕛 Midi : ${v.midi}`,
    `🕗 Soir : ${v.soir}`,
    `🎡 Événement / météo : ${v.event}`,
    `📦 Ruptures : ${btn(v.ruptures)}`,
    `😡 Réclamations : ${btn(v.reclam)}`,
    `🗨️ Retour client : ${v.retour_client}`,
    `🔨 Maintenance : ${btn(v.maint)}`,
    `📱 Avis Google : ${v.g_nb} (note ${num(v.g_note)} ★)`,
    ...(v.avisAuto && v.avis_google ? v.avis_google.map(a => `   ${etoiles(a.etoiles)} ${a.auteur || "Anonyme"}${a.texte ? " : « " + (a.texte.length > 90 ? a.texte.slice(0, 89).trim() + "…" : a.texte) + " »" : ""}`) : []),
    `📱 Avis Trip : ${v.t_nb} (note ${num(v.t_note)} ★)`,
    ...(sansOpenTable(v) ? [] : [`📱 Avis OpenTable : ${v.o_nb} (note ${num(v.o_note)} ★)`]),
    L, `👥 *SOCIAL*`, L,
    `⏰ Retards : ${btn(v.retards)}`,
    `🚫 Absences : ${btn(v.absences)}`,
    `🗣️ Briefing : 1) ${v.brief_1} 2) ${v.brief_2} 3) ${v.brief_3}`,
    `🔥 Focus vente : ${v.focus_theme} → ${num(v.focus_chiffre)} vendus`,
    `🧽 Nettoyage du jour : ${v.nettoyage}`,
    L, `✅ *CONTRÔLES*`, L,
    `COMBO : ${btn(v.combo)}`,
    ...(apo(v) ? [
      `CAISSE : ${btn(v.caisse)} écart ${ecart}`,
      `🏷️ Remises : ${eur(v.remises, 2)}`,
      `🎁 Offerts : ${eur(v.offerts, 2)}`,
      `↩️ Annulations : ${eur(v.annulations, 2)}`,
      `🧑‍🍳 Personnels : ${eur(v.personnels, 2)}`,
      ...(ANNULS_APO.some(k => +v[k] > 0) ? [`📝 Justification : ${v.annul_detail}`] : [])
    ] : [
      `CAISSE : ${btn(v.caisse)} écart ${ecart} / annulations-offerts : ${annul}`,
      `TRAQFOOD : ${btn(v.traqfood)}${v.traqfood.r === "✅" ? " (capture jointe)" : ""}`]),
    `🔪 Fin cuisine : ${heure(v.fin_cuisine)}`,
    `🔐 Fermeture : ${heure(v.h_fermeture)} → ${btn(v.fermeture)}`
  ].join("\n");
}
function msgGroupe(v, c){
  return [`👥 DEMANDE GROUPE – ${v.restaurant.toUpperCase()}`,
    `📆 Demande du ${dateLongue(v.date)}${v.contact?.r ? " (" + v.contact.r + ")" : ""}`, ``,
    `👤 ${v.nom}${String(v.societe ?? "").trim() ? " – " + v.societe : ""}`,
    `📞 ${v.tel}${String(v.mail ?? "").trim() ? " · " + v.mail : ""}`,
    `🗓️ Event : ${dateLongue(v.date_event)} à ${heure(v.horaire)}`,
    ...(+v.pax ? [`👥 ${v.pax} participants`] : []),
    ...(+v.budget ? [`💶 Budget : ${eur(v.budget, 2)} TTC / pax${c.montant ? " → " + eur(c.montant) + " TTC estimés" : ""}`] : []),
    ...(String(v.commentaire ?? "").trim() ? [`💬 ${v.commentaire}`] : [])].join("\n");
}
function msgAchat(v){
  const t = x => String(x ?? "").trim();
  return [`🛒 DEMANDE D'ACHAT – ${v.restaurant.toUpperCase()}`,
    `📆 Demande du ${dateLongue(v.date)} par ${v.chef}`, ``,
    `📦 ${v.produit}${t(v.plat) ? " (pour : " + v.plat + ")" : ""}`,
    `🚦 Urgence : ${v.urgence?.r || "—"}`,
    `🔎 ${v.precisions}`,
    `⚖️ ${v.volume} / semaine`,
    ...(t(v.commentaire) ? [`💬 ${v.commentaire}`] : [])].join("\n");
}
function msgHebdo(v){
  return `Point hebdo – ${v.restaurant} – ${periode(v)} – ${v.manager}`;
}
/* ======================= fin de la configuration ======================= */
