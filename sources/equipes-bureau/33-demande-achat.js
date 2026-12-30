/* ---------- Demande d'achat dans tous les restaurants (30/12/2026) : postes de ACHAT.postes seulement ----------
   Mêmes questions que CONFIG.achat de l'accueil. Le script des demandes vérifie le code Bureau (même liste : ACHAT_PARTOUT)
   et ajoute la ligne en bas du fichier « Demandes Produits – <restaurant> » du restaurant choisi. */
const ACHAT = {
  base: "reel",   // "reel" (site des équipes) = vrais fichiers des restaurants ; "" (prototype) = copies TEST
  postes: ["sal-chef"],
  urgences: ["Haute", "Normale", "Basse"],
  champs: [   // [id, libellé, exemple, max, zone de texte ?, facultatif ?]
    ["chef", "Demandé par (chef)", "Prénom", 80],
    ["plat", "Plat concerné", "Ex. Burrata, pesto, tomates", 200],
    ["produit", "Produit demandé", "Ex. Burrata 125 g", 200],
    ["precisions", "Précisions (qualité, origine, calibre, marque…)", "", 300, true],
    ["volume", "Volume estimé / semaine", "Ex. 40 pièces, 5 kg", 100],
    ["urgence"],
    ["commentaire", "Commentaire", "", 300, true, true]
  ]
};
const voitAchat = () => !!session && ACHAT.postes.includes(profil().fiche);
const restosAchat = () => VIS.restaurants.filter(r => !VIS.retires.includes(r));
const jourAchat = () => new Date(Date.now() - 6 * 3600e3).toLocaleDateString("en-CA", {timeZone: "Europe/Paris"});   // la date change à 6h, comme dans les Flash
const cleAchat = () => CLE_SESSION + "-achat-" + session.nom;
let achat = null, achatEnvoi = null;   // achatEnvoi : la demande partie, gardée telle quelle pour réessayer sans doublon
function achatVide(resto, chef){ return {restaurant: resto || "", chef: chef || profil().nom.split(" ")[0]}; }
function garderAchat(){ if (!session.comme) try { localStorage.setItem(cleAchat(), JSON.stringify(achat)); } catch(e) {} }
function manqueAchat(){ return [["restaurant"], ...ACHAT.champs].filter(c => !c[5] && !String(achat[c[0]] || "").trim()).length; }
function ecranAchat(){
  ecran = "achat"; barre(false); afficherStatut("");
  if (!achat || session.comme){
    achat = null;
    if (!session.comme) try { achat = JSON.parse(localStorage.getItem(cleAchat())); } catch(e) {}
    achat = achat || achatVide();
    if (!restosAchat().includes(achat.restaurant)) achat.restaurant = "";
  }
  enTete("🛒 Demande d'achat", profil().nom, session.comme ? "Consultation seulement" : "Une demande par produit", "← Bureau");
  const champ = ([id, label, ex, max, zone, facultatif]) => id === "urgence"
    ? `<div class="f"><label class="l">Urgence <span class="req">*</span></label><div class="seg" id="a-urgence">${ACHAT.urgences.map(u => `<button type="button" data-u="${u}" class="${achat.urgence === u ? "on" : ""}">${u}</button>`).join("")}</div></div>`
    : `<div class="f"><label class="l" for="a-${id}">${esc(label)} ${facultatif ? `<span class="opt">(facultatif)</span>` : `<span class="req">*</span>`}</label>${zone
      ? `<textarea id="a-${id}" data-a="${id}" maxlength="${max}">${esc(achat[id] || "")}</textarea>`
      : `<input type="text" id="a-${id}" data-a="${id}" maxlength="${max}" placeholder="${esc(ex)}" value="${esc(achat[id] || "")}" autocomplete="off">`}</div>`;
  app.innerHTML = `<section class="card"><h2>📍 Restaurant</h2>
      <div class="f"><label class="l" for="a-resto">Restaurant <span class="req">*</span></label>
        <select id="a-resto"><option value="">Choisir le restaurant…</option>${restosAchat().map(r => `<option ${achat.restaurant === r ? "selected" : ""}>${esc(r)}</option>`).join("")}</select></div>
      <div class="f"><label class="l">Date de la demande</label><div class="intro" style="margin:0;font-weight:600;color:var(--ink)">📅 ${esc(dateLongue(jourAchat()))}</div></div></section>
    <section class="card"><h2>🛒 Le produit</h2>${ACHAT.champs.map(champ).join("")}</section>
    <section class="card"><button type="button" class="btn" id="a-ok">Envoyer la demande</button><p class="intro" id="a-reste" style="margin:8px 0 0;text-align:center"></p></section>`;
  const maj = () => { const n = manqueAchat();
    $("#a-ok").disabled = !!session.comme || n > 0;
    $("#a-reste").textContent = session.comme ? "👁️ Aperçu : l'envoi est réservé à cette personne." : n ? `Encore ${n} réponse${n > 1 ? "s" : ""} obligatoire${n > 1 ? "s" : ""}` : `Ira dans le fichier « Demandes Produits – ${achat.restaurant} »`; };
  const note = (k, x) => { achat[k] = x; garderAchat(); maj(); };
  $("#a-resto").addEventListener("change", e => note("restaurant", e.target.value));
  app.querySelectorAll("[data-a]").forEach(i => i.addEventListener("input", () => note(i.dataset.a, i.value)));
  app.querySelectorAll("[data-u]").forEach(b => b.addEventListener("click", () => { app.querySelectorAll("[data-u]").forEach(x => x.classList.toggle("on", x === b)); note("urgence", b.dataset.u); }));
  $("#a-ok").addEventListener("click", () => { if (session.comme || manqueAchat()) return;
    achatEnvoi = {action: "achat", id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), code: session.c, restaurant: achat.restaurant, date_demande: jourAchat()};
    ACHAT.champs.forEach(([id]) => { achatEnvoi[id] = String(achat[id] || "").trim(); });
    if (ACHAT.base) achatEnvoi.base = ACHAT.base;
    envoyerAchat(); });
  maj(); scrollTo(0, 0);
}
async function envoyerAchat(){
  const d = achatEnvoi; ecran = "achat-envoi"; barre(false);
  const ici = () => ecran === "achat-envoi" && achatEnvoi === d;
  enTete("🛒 Demande d'achat", d.restaurant, d.produit, false);   // pas de retour pendant l'envoi
  app.innerHTML = `<section class="card"><div class="statut">⏳ Enregistrement de la demande…</div></section>`; scrollTo(0, 0);
  const stop = new AbortController(), minuteur = setTimeout(() => stop.abort(), 60000);
  let r = null;
  try { r = await fetch(CONFIG.urlScript, {method: "POST", signal: stop.signal, headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(d)}).then(x => x.json()); } catch(e) {}
  clearTimeout(minuteur);
  if (r && r.ok){ achat = achatVide(d.restaurant, d.chef); garderAchat(); }   // on garde le restaurant et le chef pour enchaîner
  if (!ici()) return;
  enTete("🛒 Demande d'achat", d.restaurant, d.produit, "← Bureau");
  if (r && r.ok){
    app.innerHTML = `<section class="card"><div class="statut ok">✅ Demande ${esc(r.numero ? r.numero + " " : "")}ajoutée dans « ${esc(r.fichier || "Demandes Produits – " + d.restaurant)} »${r.ligne ? ` (ligne ${esc(r.ligne)})` : ""}</div>
      <div class="stack" style="margin-top:12px"><button type="button" class="btn" id="a-autre">Demander un autre produit</button><button type="button" class="btn sec" id="a-fin">Retour au Bureau</button></div></section>`;
    $("#a-autre").addEventListener("click", ecranAchat); $("#a-fin").addEventListener("click", accueil);
  } else {
    app.innerHTML = `<section class="card"><div class="statut ko">${r && r.erreur === "code" ? "⚠️ Code refusé." : "⚠️ Pas encore enregistrée (connexion ?)."} La saisie est gardée.</div>
      <div class="stack" style="margin-top:12px"><button type="button" class="btn" id="a-re">🔄 Réessayer</button><button type="button" class="btn sec" id="a-modif">Modifier la demande</button></div></section>`;
    $("#a-re").addEventListener("click", envoyerAchat); $("#a-modif").addEventListener("click", ecranAchat);
  }
}

