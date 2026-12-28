/* ---------- Affichages obligatoires (17/12/2026, demande Léo) : liste tirée de son fichier « Audit affichage obligatoire brasserie Paris »
   (statuts Obligatoire + Conditionnel ; les « Recommandé » et « Document » sont laissés de côté). Pour chaque affichage : nom, où le mettre,
   contenu exigé, image d'exemple dessinée (SVG) et une case « affiché dans le restaurant ». Prototype : coches gardées sur l'appareil. ---------- */
const KEY_AFF = "flash-jbg-affichages";
let filtreAff = "tout", restoAff = "", lieuAff = "tout";
const LIEUX_AFF = {mur:["🧱","Au mur","À afficher au mur : obligatoire"], classeur:["📁","Classeur","Peut être rangé dans le classeur « Affichages », en libre accès pour le personnel (la loi dit « par tout moyen »)"], carte:["📋","Sur la carte","Sur la carte, le menu ou un chevalet : pas besoin d'affiche au mur"]};
const ZONES_AFF = {"Extérieur / entrée":"🚪", "Salle - clientèle":"🍽️", "Alcool & débit de boissons":"🍷", "Personnel - droit du travail":"👔", "Sécurité incendie / ERP":"🧯", "Gaz, électricité, équipements":"⚡", "Hygiène - cuisine":"🧼"};
function cochesAff(){ try { return JSON.parse(localStorage.getItem(KEY_AFF)) || {}; } catch(e) { return {}; } }
function cocherAff(resto, id, s){
  const t = cochesAff(); t[resto] = t[resto] || {};
  if (s) t[resto][id] = {s, d: new Date().toISOString().slice(0, 10)}; else delete t[resto][id];
  try { localStorage.setItem(KEY_AFF, JSON.stringify(t)); } catch(e) {}
}
/* Image d'exemple : petit dessin SVG selon le type d'affichage (x) et son picto (p). viewBox 120 x 160 (format affiche). */
function svgAff(a){
  const X = s => esc(String(s)), coupe = (s, n) => { const m = String(s).split(" "), l = [""]; m.forEach(w => { if ((l[l.length-1] + " " + w).trim().length > n) l.push(w); else l[l.length-1] = (l[l.length-1] + " " + w).trim(); }); return l; };
  const txt = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.t || 8}" font-weight="${o.g || 700}" fill="${o.c || "#222"}" text-anchor="${o.a || "middle"}" font-family="Arial,Helvetica,sans-serif">${X(s)}</text>`;
  const bloc = (y, s, n, o = {}) => coupe(s, n).map((l, i) => txt(o.x || 60, y + i * ((o.t || 8) + 2), l, o)).join("");
  const lignes = (y, nb, o = {}) => Array.from({length: nb}, (_, i) => `<rect x="${o.x || 16}" y="${y + i * (o.e || 8)}" width="${(o.w || 88) - (i % 3) * 14}" height="3" rx="1.5" fill="${o.c || "#d5d2cb"}"/>`).join("");
  const emo = (x, y, p, t = 26) => `<text x="${x}" y="${y}" font-size="${t}" text-anchor="middle" dominant-baseline="central">${X(p)}</text>`;
  const feuille = (bord = "#bbb") => `<rect x="4" y="4" width="112" height="152" rx="3" fill="#fff" stroke="${bord}" stroke-width="1.5"/>`;
  const titreAff = coupe(a.t.replace(/\s*\(.*?\)\s*/g, " ").replace(/ - .*/, ""), 21).slice(0, 4);
  let c = "";
  switch (a.x){
    case "menu": c = `<rect x="2" y="2" width="116" height="156" rx="6" fill="#3b2a1e"/><rect x="10" y="10" width="100" height="140" rx="2" fill="#fbf6ea"/>
      ${txt(60, 28, a.p === "🍷" ? "NOS VINS" : a.p === "🧒" ? "MENU ENFANT" : "MENU", {t: 12, c: "#3b2a1e"})}
      ${(a.p === "🍷" ? [["Bordeaux AOP 75 cl", "32 €"], ["Côtes du Rhône 75 cl", "28 €"], ["Verre de blanc 12 cl", "6 €"], ["Rosé IGP 75 cl", "26 €"], ["Champagne 75 cl", "65 €"]]
        : a.p === "🌙" ? [["Café", "2,50 €"], ["Demi pression", "4 €"], ["Cocktail", "11 €"]]
        : [["Entrée + plat", "19,50 €"], ["Plat du jour", "15 €"], ["Dessert", "8 €"], ["Boisson non comprise", ""]]).map(([n, p], i) => txt(16, 46 + i * 15, n, {t: 7, g: 400, a: "start"}) + txt(104, 46 + i * 15, p, {t: 7, a: "end"})).join("")}
      ${a.p === "🌙" ? bloc(108, "À partir de 22 h, les tarifs sont majorés de 1 €", 26, {t: 6.5, c: "#b3262d"}) : ""}
      ${txt(60, 138, "Prix service compris (15 %)", {t: 6.5, g: 400, c: "#6a5a4a"})}`; break;
    case "prix": c = `<rect x="2" y="2" width="116" height="156" rx="6" fill="#1f2a24"/><rect x="8" y="8" width="104" height="144" rx="3" fill="none" stroke="#c9b27a"/>
      ${txt(60, 24, "NOS PRIX", {t: 11, c: "#f3e7c4"})}${txt(84, 36, "Comptoir", {t: 5.5, c: "#c9b27a"})}${txt(104, 36, "Salle", {t: 5.5, c: "#c9b27a"})}
      ${[["Café", "1,80", "2,50"], ["Demi pression 25 cl", "3,50", "4,50"], ["Bière 33 cl", "5", "6"], ["Jus de fruit 25 cl", "4", "5"], ["Soda 33 cl", "4", "5"], ["Eau minérale 50 cl", "3,50", "4,50"], ["Anisé 2 cl", "3,50", "4"], ["Plat du jour", "", "15"], ["Sandwich", "6", "7"]].map(([n, p1, p2], i) => txt(13, 48 + i * 11, n, {t: 6, g: 400, c: "#fff", a: "start"}) + txt(84, 48 + i * 11, p1, {t: 6, c: "#fff"}) + txt(104, 48 + i * 11, p2, {t: 6, c: "#fff"})).join("")}
      ${txt(60, 150, "Prix service compris", {t: 5.5, g: 400, c: "#c9b27a"})}`; break;
    case "licence": c = `<circle cx="60" cy="80" r="54" fill="#fff" stroke="#0b245e" stroke-width="6"/><circle cx="60" cy="80" r="44" fill="none" stroke="#b3262d" stroke-width="2"/>
      ${txt(60, 62, "LICENCE", {t: 12, c: "#0b245e"})}${txt(60, 100, "IV", {t: 34, c: "#b3262d"})}`; break;
    case "interdit": c = `<rect x="4" y="4" width="112" height="152" rx="4" fill="#fff" stroke="#bbb"/>${emo(60, 62, a.p, 40)}
      <circle cx="60" cy="62" r="36" fill="none" stroke="#d0021b" stroke-width="8"/><line x1="35" y1="37" x2="85" y2="87" stroke="#d0021b" stroke-width="8"/>
      ${bloc(118, a.p === "💨" ? "INTERDICTION DE VAPOTER" : "INTERDICTION DE FUMER", 14, {t: 9.5, c: "#d0021b"})}`; break;
    case "paiement": c = feuille() + txt(60, 24, "Paiements acceptés", {t: 9}) + [["CB", "#0b245e"], ["VISA", "#1a1f71"], ["Mastercard", "#eb001b"], ["Titres-resto", "#e07b00"]].map(([n, col], i) =>
        `<rect x="${i % 2 ? 64 : 14}" y="${36 + Math.floor(i / 2) * 30}" width="42" height="24" rx="4" fill="${col}"/>${txt(i % 2 ? 85 : 35, 51 + Math.floor(i / 2) * 30, n, {t: 6.5, c: "#fff"})}`).join("")
        + `<rect x="14" y="104" width="92" height="34" rx="4" fill="#fff1dc"/>` + bloc(118, "CB à partir de 10 € · Chèques refusés", 22, {t: 7, c: "#c26a00"}); break;
    case "camera": c = `<rect x="4" y="4" width="112" height="152" rx="4" fill="#fff" stroke="#2f5bb5" stroke-width="2"/><rect x="4" y="4" width="112" height="56" rx="4" fill="#2f5bb5"/>${emo(60, 32, "📹", 30)}
      ${bloc(74, "ÉTABLISSEMENT SOUS VIDÉOPROTECTION", 18, {t: 8.5, c: "#2f5bb5"})}${lignes(100, 5, {e: 9})}${txt(60, 150, "Droits : contact@… · CNIL", {t: 5.5, g: 400, c: "#666"})}`; break;
    case "chevalet": c = `<path d="M20 150 L44 18 L76 18 L100 150 Z" fill="#fbf6ea" stroke="#8a7a66" stroke-width="2"/>${emo(60, 46, a.p, 22)}
      ${bloc(80, a.p === "💧" ? "Eau potable gratuite sur simple demande" : "Allergènes : la liste par plat est à votre disposition, demandez-la", a.p === "💧" ? 12 : 13, {t: 7.5, c: "#3b2a1e"})}`; break;
    case "ardoise": c = `<rect x="2" y="2" width="116" height="156" rx="4" fill="#8b5a2b"/><rect x="9" y="9" width="102" height="142" rx="2" fill="#26302b"/>
      ${a.p === "🥩" ? txt(60, 30, "Origine de nos viandes", {t: 8.5, c: "#fff"}) + [["Bœuf", "France"], ["Haché", "France"], ["Volaille", "France"], ["Porc", "Espagne"], ["Agneau", "Irlande"]].map(([n, o], i) => txt(18, 52 + i * 16, n + " :", {t: 7.5, g: 400, c: "#e8e2d0", a: "start"}) + txt(102, 52 + i * 16, o, {t: 7.5, c: "#fff", a: "end"})).join("")
        : txt(60, 32, "HAPPY HOUR", {t: 11, c: "#ffd34d"}) + txt(60, 48, "17 h – 19 h", {t: 8, c: "#fff"}) + bloc(72, "Cocktails : -30 %", 20, {t: 7.5, g: 400, c: "#e8e2d0"}) + bloc(92, "Cocktails sans alcool : -30 %", 20, {t: 7.5, g: 400, c: "#e8e2d0"})}`; break;
    case "faitmaison": c = feuille() + `<path d="M24 76 L60 40 L96 76 L96 120 L24 120 Z" fill="#fff" stroke="#222" stroke-width="5" stroke-linejoin="round"/><ellipse cx="60" cy="96" rx="20" ry="8" fill="#222"/><rect x="78" y="93" width="16" height="5" rx="2" fill="#222"/>`
        + txt(60, 142, "fait maison", {t: 11}); break;
    case "mineurs": c = feuille() + `<rect x="4" y="4" width="112" height="40" fill="#0b245e"/>` + bloc(18, "PROTECTION DES MINEURS ET RÉPRESSION DE L'IVRESSE PUBLIQUE", 24, {t: 6.5, c: "#fff"})
        + `<circle cx="60" cy="68" r="18" fill="#fff" stroke="#d0021b" stroke-width="4"/>` + txt(60, 73, "-18", {t: 13, c: "#d0021b"}) + bloc(98, "Code de la santé publique — extraits", 26, {t: 5.5, g: 400, c: "#555"}) + lignes(108, 6, {e: 7}); break;
    case "etalage": c = `<rect x="2" y="2" width="116" height="156" rx="4" fill="#f4efe6"/>` + [40, 96, 150].map(y => `<rect x="8" y="${y}" width="104" height="4" fill="#8b5a2b"/>`).join("")
        + ["#f2a900", "#e0412a", "#3a9a3a", "#2f5bb5", "#b6d7ef", "#f2a900", "#d63c8a", "#3a9a3a", "#e0412a", "#b6d7ef"].map((col, i) => { const r = i < 5 ? 0 : 1, x = 14 + (i % 5) * 20, y = r ? 70 : 14;
          return `<rect x="${x + 4}" y="${y}" width="6" height="7" fill="${col}"/><rect x="${x}" y="${y + 6}" width="14" height="${r ? 20 : 20}" rx="3" fill="${col}"/>`; }).join("")
        + txt(60, 120, "Boissons sans alcool", {t: 8}) + txt(60, 132, "10 bouteilles minimum", {t: 6.5, g: 400, c: "#555"}) + txt(60, 142, "séparées des alcools", {t: 6.5, g: 400, c: "#555"}); break;
    case "urgences": c = feuille() + `<rect x="4" y="4" width="112" height="26" fill="#d0021b"/>` + txt(60, 21, "NUMÉROS D'URGENCE", {t: 9, c: "#fff"})
        + [["15", "SAMU"], ["18", "Pompiers"], ["17", "Police"], ["112", "Urgences"]].map(([n, l], i) => `<rect x="12" y="${38 + i * 24}" width="30" height="20" rx="4" fill="#fdeaea"/>` + txt(27, 52 + i * 24, n, {t: 11, c: "#d0021b"}) + txt(50, 52 + i * 24, l, {t: 8, a: "start"})).join("")
        + txt(60, 145, "Adresse : 12 rue … 75001 Paris", {t: 5.5, g: 400, c: "#555"}); break;
    case "incendie": c = feuille() + `<rect x="4" y="4" width="112" height="34" fill="#d0021b"/>` + bloc(18, "CONSIGNES EN CAS D'INCENDIE", 18, {t: 8, c: "#fff"})
        + ["Donner l'alerte", "Appeler le 18", "Évacuer le public", "Fermer les portes"].map((l, i) => `<circle cx="18" cy="${54 + i * 18}" r="6" fill="#d0021b"/>` + txt(18, 57 + i * 18, i + 1, {t: 7, c: "#fff"}) + txt(30, 57 + i * 18, l, {t: 7, g: 400, a: "start"})).join("")
        + txt(60, 134, "Responsable évacuation :", {t: 6, g: 400, c: "#555"}) + txt(60, 145, "Nom Prénom", {t: 6.5}); break;
    case "horaires": c = feuille() + `<rect x="4" y="4" width="112" height="32" fill="#2f5bb5"/>` + titreAff.slice(0, 3).map((l, i) => txt(60, 14 + i * 8, l, {t: 6.5, c: "#fff"})).join("")
        + Array.from({length: 8}, (_, i) => `<line x1="12" y1="${40 + i * 13}" x2="108" y2="${40 + i * 13}" stroke="#ccc"/>`).join("") + `<line x1="40" y1="40" x2="40" y2="131" stroke="#ccc"/><line x1="74" y1="40" x2="74" y2="131" stroke="#ccc"/>`
        + ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((j, i) => txt(26, 50 + i * 13, j, {t: 6})).join("") + Array.from({length: 7}, (_, i) => txt(57, 50 + i * 13, "9h-15h", {t: 5.5, g: 400}) + txt(91, 50 + i * 13, "18h-23h", {t: 5.5, g: 400})).join("")
        + txt(60, 146, "Repos : 30 min", {t: 6, g: 400, c: "#555"}); break;
    case "plan": c = feuille() + txt(60, 18, "PLAN D'ÉVACUATION", {t: 8, c: "#1d7a3a"}) + `<rect x="14" y="26" width="92" height="104" fill="#f6f6f6" stroke="#333" stroke-width="2"/>
      <line x1="62" y1="26" x2="62" y2="84" stroke="#333" stroke-width="2"/><line x1="14" y1="84" x2="88" y2="84" stroke="#333" stroke-width="2"/>${txt(38, 58, "Salle", {t: 6, g: 400})}${txt(84, 58, "Cuisine", {t: 6, g: 400})}${txt(52, 110, "Bar", {t: 6, g: 400})}
      <path d="M84 70 L84 98 L40 98 L40 124" fill="none" stroke="#1d7a3a" stroke-width="3" stroke-dasharray="5 3"/><path d="M34 120 L40 130 L46 120 Z" fill="#1d7a3a"/>
      <rect x="30" y="128" width="20" height="6" fill="#1d7a3a"/><circle cx="84" cy="70" r="5" fill="#d0021b"/>${txt(60, 146, "● Vous êtes ici", {t: 6, c: "#d0021b"})}`; break;
    case "sortie": c = `<rect x="4" y="44" width="112" height="72" rx="4" fill="#1d7a3a"/>${emo(38, 74, "🏃", 30)}<path d="M66 74 L92 74 M84 64 L94 74 L84 84" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>${txt(60, 108, "SORTIE DE SECOURS", {t: 8, c: "#fff"})}`; break;
    case "extincteur": c = `<rect x="14" y="10" width="92" height="92" rx="6" fill="#d0021b"/>${emo(60, 56, "🧯", 44)}${txt(60, 96, "EXTINCTEUR", {t: 8, c: "#fff"})}
      <rect x="22" y="112" width="76" height="40" rx="4" fill="#fff" stroke="#999"/>${txt(60, 126, "Vérifié le 12/03/2026", {t: 6.5})}${txt(60, 140, "Prochaine : 03/2027", {t: 6, g: 400, c: "#555"})}`; break;
    case "dae": c = `<rect x="14" y="30" width="92" height="92" rx="6" fill="#1d7a3a"/>${emo(60, 70, "❤️", 40)}<path d="M62 56 L54 72 L64 72 L56 88" stroke="#fff" stroke-width="4" fill="none"/>${txt(60, 114, "DÉFIBRILLATEUR", {t: 7.5, c: "#fff"})}`; break;
    case "pictos": c = feuille() + (a.p === "🧪"
        ? `<rect x="40" y="14" width="40" height="56" rx="6" fill="#e8eefb" stroke="#2f5bb5" stroke-width="2"/><path d="M60 30 L72 42 L60 54 L48 42 Z" fill="#fff" stroke="#d0021b" stroke-width="3"/>${emo(60, 42, "☠️", 10)}`
          + bloc(86, "Ne jamais mélanger Javel et détartrant", 20, {t: 7, c: "#d0021b"}) + txt(60, 120, "Fiches de sécurité :", {t: 6, g: 400, c: "#555"}) + txt(60, 132, "classeur du local ménage", {t: 6.5})
        : `<path d="M30 14 L52 52 L8 52 Z" fill="#ffd200" stroke="#222" stroke-width="2"/>${emo(30, 40, "🚶", 14)}<circle cx="90" cy="34" r="20" fill="#2f5bb5"/>${emo(90, 34, "🧤", 18)}
          <rect x="10" y="74" width="40" height="40" rx="4" fill="#1d7a3a"/><path d="M30 82 L30 106 M18 94 L42 94" stroke="#fff" stroke-width="6"/><path d="M90 72 L112 112 L68 112 Z" fill="#ffd200" stroke="#222" stroke-width="2"/>${emo(90, 100, "🔥", 14)}`
          + txt(30, 64, "Sol glissant", {t: 5.5, g: 400}) + txt(90, 64, "Gants", {t: 5.5, g: 400}) + txt(30, 126, "Trousse", {t: 5.5, g: 400}) + txt(90, 126, "Surface chaude", {t: 5.5, g: 400})); break;
    case "gaz": c = feuille() + `<rect x="4" y="4" width="112" height="34" fill="#ffd200"/>` + bloc(18, "EN CAS D'ODEUR DE GAZ", 16, {t: 8.5})
        + ["Ne rien allumer ni éteindre", "Fermer la vanne générale", "Ouvrir les fenêtres", "Évacuer", "Appeler le 18 et GRDF"].map((l, i) => txt(14, 56 + i * 15, (i + 1) + ". " + l, {t: 6.5, g: 400, a: "start"})).join("")
        + txt(60, 146, "Vanne : derrière le piano", {t: 6, c: "#c26a00"}); break;
    case "coupure": c = `<rect x="2" y="2" width="116" height="156" rx="4" fill="#eee"/>` + [["COUPURE GAZ", "#ffd200", "#222"], ["COUPURE ÉLECTRICITÉ", "#d0021b", "#fff"], ["ARRÊT D'EAU", "#2f5bb5", "#fff"]].map(([l, f, t], i) =>
        `<rect x="10" y="${14 + i * 48}" width="100" height="36" rx="4" fill="${f}" stroke="#222"/>` + txt(60, 36 + i * 48, l, {t: 7.5, c: t})).join(""); break;
    case "danger": c = feuille() + `<path d="M60 14 L106 94 L14 94 Z" fill="#ffd200" stroke="#222" stroke-width="3" stroke-linejoin="round"/><path d="M64 40 L52 66 L62 66 L54 86" stroke="#222" stroke-width="5" fill="none"/>`
        + bloc(112, "DANGER ÉLECTRIQUE", 20, {t: 8.5}) + bloc(128, "Accès réservé aux personnes habilitées", 22, {t: 6, g: 400, c: "#555"}); break;
    default: c = feuille() + `<rect x="4" y="4" width="112" height="44" fill="var(--c,#2f5bb5)"/>` + titreAff.map((l, i) => txt(60, 16 + i * 9.5, l, {t: 7.2, c: "#fff"})).join("")
        + emo(60, 72, a.p, 26) + lignes(96, 6, {e: 9});
  }
  return `<svg viewBox="0 0 120 160" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Exemple : ${X(a.t)}">${c}</svg>`;
}
function svgDuerp(nom){
  const lignes = [];
  nom.split(/\s+/).forEach(m => { const d = lignes.length - 1; if (d >= 0 && (lignes[d] + " " + m).length <= 12) lignes[d] += " " + m; else lignes.push(m); });
  const t = lignes.length > 2 ? 30 : 40;
  return `<svg viewBox="0 0 364 526" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Couverture DUERP ${esc(nom)}"><rect width="364" height="526" fill="#fff"/><rect y="118" width="364" height="408" fill="#2336a5"/><text x="20" y="168" fill="#fff" font-family="sans-serif" font-weight="700" font-size="16">Document Unique d'Évaluation</text><text x="20" y="190" fill="#fff" font-family="sans-serif" font-weight="700" font-size="16">des Risques Professionnels</text>${lignes.map((l, i) => `<text x="20" y="${262 + i * (t + 10)}" fill="#fff" font-family="sans-serif" font-weight="800" font-size="${t}">${esc(l)}</text>`).join("")}<circle cx="320" cy="480" r="60" fill="#3fa9c9" opacity=".8"/></svg>`;
}
function pageAffichages(p){
  const restos = mesRestos().map(r => r.nom);
  const fixe = restoVu();
  const resto = fixe || (restos.includes(restoAff) ? restoAff : "");
  const choix = fixe ? "" : `<section class="card"><h2>🏪 Restaurant</h2><select id="af-resto" class="af-select"><option value="">Choisir un restaurant…</option>${restos.map(r => `<option${r === resto ? " selected" : ""}>${esc(r)}</option>`).join("")}</select></section>`;
  if (!resto){ app.innerHTML = choix + `<div class="statut">Choisissez le restaurant à contrôler.</div>`; brancherAff(p); return; }
  document.documentElement.style.setProperty("--c", couleur(resto));
  const concerne = a => !(a.sauf || []).includes(resto) && (a.seul ? a.seul.includes(resto) : !a.min || (a.min >= 50 ? (p.plus50 || []).includes(resto) : !(p.moins11 || []).includes(resto)));   // seuils d'effectif (11 / 50 salariés)
  const zones = p.zones.map(z => ({...z, l: z.l.filter(concerne).map(a => a.par && a.par[resto] ? {...a, ...a.par[resto]} : a)})).filter(z => z.l.length);
  const coches = cochesAff()[resto] || {}, tous = zones.flatMap(z => z.l);
  const etat = a => { const s = (coches[a.id] || {}).s || ""; return s === "nc" && !a.si ? "" : s; };   // « Non concerné » ignoré si la ligne est devenue obligatoire
  const n = s => tous.filter(a => etat(a) === s).length, aFaire = tous.length - n("oui") - n("nc");
  const visible = a => (lieuAff === "tout" || (a.m || "mur") === lieuAff) && (filtreAff === "tout" || (filtreAff === "afaire" ? !etat(a) : !!etat(a)));
  const nLieu = m => tous.filter(a => (a.m || "mur") === m).length;
  const dateFr = d => d ? d.slice(8, 10) + "/" + d.slice(5, 7) : "";
  const rs = (p.raisonSociale || {})[resto];   /* DUERP : couverture au nom de la raison sociale du restaurant */
  const visuel = a => a.rs ? svgDuerp(rs || "RAISON SOCIALE") : a.img ? `<img src="${esc(a.img)}" alt="Modèle : ${esc(a.t)}" loading="lazy">` : svgAff(a);   /* modèle officiel (image) sinon dessin d'exemple */
  const carte = a => { const e = etat(a), c = coches[a.id] || {};
    return `<div class="af-item ${e === "oui" ? "ok" : e === "nc" ? "nc" : ""}" data-id="${a.id}">
      <details><summary><span class="af-mini${a.paysage ? " paysage" : ""}">${visuel(a)}</span><span class="af-tx"><b>${esc(a.t)}</b><small>📍 ${esc(a.ou)}</small>${(L => `<em class="${a.m === "classeur" ? "cl" : a.m === "carte" ? "ct" : "mur"}">${L[0]} ${L[1]}</em>`)(LIEUX_AFF[a.m || "mur"])}${a.img && a.kind !== "ex" ? (a.kind === "jbg" ? `<em class="jbg">Affiche JBG</em>` : `<em class="off">Modèle officiel</em>`) : ""}${a.si ? `<em>Si concerné</em>` : ""}</span></summary>
        <div class="af-detail"><figure class="af-grand${a.img && a.kind !== "ex" ? " officiel" : ""}${a.paysage ? " paysage" : ""}">${visuel(a)}<figcaption>${a.kind === "ex" ? `Exemple : à quoi l'affichage doit ressembler${a.rs ? `<br><small>${rs ? `Votre DUERP est au nom de la société « ${esc(rs)} »` : "Votre DUERP est au nom de la société (raison sociale) du restaurant"}</small>` : ""}${a.achat ? `<br><a class="af-dl" href="${esc(a.achat)}" target="_blank" rel="noopener">🛒 Où l'acheter</a>` : ""}${a.doc ? `<br><a class="af-dl" href="${esc(a.doc)}" download="${esc(a.docNom || "")}">⬇️ Télécharger l'affiche (${esc(a.docType || "fichier")})</a>` : ""}` : a.img ? `${a.kind === "jbg" ? "📄 Affiche JBG prête à imprimer" : "✅ Modèle officiel à reproduire tel quel"}${a.kind === "jbg" ? "" : `<br><small>${esc(a.src || "")}</small>`}<br>${a.doc ? `<a class="af-dl" href="${esc(a.doc)}" download="${esc(a.docNom || "")}">⬇️ Télécharger ${a.kind === "jbg" ? "l'affiche" : "le modèle"} (${esc(a.docType || "fichier")})</a>` : ""}` : "Exemple : à quoi l'affichage doit ressembler"}</figcaption></figure>
          <p class="note af-lieu" style="margin:0 0 10px">${LIEUX_AFF[a.m || "mur"][0]} ${LIEUX_AFF[a.m || "mur"][2]}.${a.mq ? `<br><small>${esc(a.mq)}</small>` : ""}</p>
          <p class="aide">📍 Où l'afficher</p><p class="af-p">${esc(a.ou)}</p>
          <p class="aide">📝 Ce qu'il doit y avoir</p><p class="af-p">${esc(a.d)}</p>
          <p class="aide">📏 Comment l'afficher</p><p class="af-p">${esc(a.f)}</p>
          ${a.si ? `<p class="note" style="margin:10px 0 0">⚠️ Seulement si : ${esc(a.si)}</p>` : ""}<p class="af-ref">Réf. ${esc(a.id)}</p></div></details>
      <div class="af-actions"><label class="af-coche"><input type="checkbox" data-c="oui"${e === "oui" ? " checked" : ""}><span>${e === "oui" ? `${a.m === "classeur" ? "Dans le classeur" : a.m === "carte" ? "Sur la carte" : "Affiché"}${c.d ? " · coché le " + dateFr(c.d) : ""}` : (a.m === "classeur" ? "Dans le classeur" : a.m === "carte" ? "Sur la carte" : "Affiché dans le restaurant")}</span></label>
        ${a.si ? `<button type="button" class="af-nc${e === "nc" ? " on" : ""}" data-c="nc">${e === "nc" ? "✓ Non concerné" : "Non concerné"}</button>` : ""}</div></div>`; };
  const pct = Math.round((tous.length - aFaire) / tous.length * 100);
  app.innerHTML = `${vueComme && !verrouille() ? bandeauApercu(vueComme) : ""}${choix}
    <section class="card"><h2>✅ Contrôle des affichages</h2><p class="aide" style="margin:-6px 0 12px">${esc(resto)} · ${tous.length} affichages à vérifier. Ouvrez chaque ligne pour voir l'exemple, puis cochez quand l'affichage est en place.</p>
      <div class="ad-compte"><div class="ok"><b>${n("oui")}</b><small>✅ En place</small></div><div class="ko"><b>${aFaire}</b><small>❌ Pas encore</small></div><div class="bl"><b>${n("nc")}</b><small>➖ Non concernés</small></div></div>
      <div class="af-barre"><i style="width:${pct}%"></i></div><p class="aide" style="margin:6px 0 0;text-align:right">${pct} % fait</p></section>
    <div class="seg seg-etapes" style="margin-bottom:14px">${[["tout", "Tout"], ["afaire", "Pas encore"], ["fait", "Faits"]].map(([k, l]) => `<button type="button" data-f="${k}" class="${k === filtreAff ? "on" : ""}">${l}</button>`).join("")}</div>
    <div class="seg seg-etapes" style="margin:-6px 0 14px">${[["tout", "Tout"], ...Object.entries(LIEUX_AFF).map(([k, L]) => [k, `${L[0]} ${L[1]} (${nLieu(k)})`])].map(([k, l]) => `<button type="button" data-l="${k}" class="${k === lieuAff ? "on" : ""}">${l}</button>`).join("")}</div>
    ${zones.map(z => { const l = z.l.filter(visible); return l.length ? `<section class="card"><h2>${ZONES_AFF[z.z] || "📌"} ${esc(z.z)}</h2><div class="fiches">${l.map(carte).join("")}</div></section>` : ""; }).join("")
      || `<div class="statut">${filtreAff === "afaire" ? "🎉 Tout est en place." : "Rien de coché pour l'instant."}</div>`}
    <p class="aide" style="text-align:center;margin:4px 0 20px">Liste établie à partir de l'audit « Affichage obligatoire brasserie Paris » du siège. 🧱 = à afficher au mur, 📁 = peut aller dans le classeur « Affichages » (en libre accès pour le personnel), 📋 = sur la carte. Les exemples sont indicatifs ; les modèles « officiel » sont à reproduire tels quels, les « affiches JBG » sont prêtes à imprimer.</p>`;
  brancherAff(p);
  app.querySelectorAll(".af-item [data-c]").forEach(el => el.addEventListener(el.tagName === "INPUT" ? "change" : "click", () => {
    const id = el.closest(".af-item").dataset.id, actuel = (cochesAff()[resto] || {})[id];
    cocherAff(resto, id, el.dataset.c === "oui" ? (el.checked ? "oui" : "") : (actuel && actuel.s === "nc" ? "" : "nc"));
    const ouverts = [...app.querySelectorAll(".af-item details[open]")].map(d => d.closest(".af-item").dataset.id), y = scrollY;
    pageAffichages(p); ouverts.forEach(i => { const d = app.querySelector(`.af-item[data-id="${i}"] details`); if (d) d.open = true; }); scrollTo(0, y);
  }));
}
function brancherAff(p){
  brancherApercu();
  const s = $("#af-resto"); if (s) s.addEventListener("change", () => { restoAff = s.value; pageAffichages(p); });
  app.querySelectorAll("[data-f]").forEach(b => b.addEventListener("click", () => { filtreAff = b.dataset.f; pageAffichages(p); }));
  app.querySelectorAll("[data-l]").forEach(b => b.addEventListener("click", () => { lieuAff = b.dataset.l; pageAffichages(p); }));
  scrollTo(0, 0);
}

