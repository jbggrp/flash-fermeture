/* Annuaire (14/12/2026) : contacts lus dans le Sheet « Annuaire fournisseurs » via le script des demandes (code d'accès requis) */
/* Contacts liés à des restaurants (29/12/2026) : le script ne les envoie qu'aux codes de ces restaurants (c.restos). Le siège reçoit tout :
   en « Voir comme », on ne montre que ce que verrait la personne regardée. */
const contactsVus = () => (contactsAnnuaire || []).filter(c => !c.restos || (restoVu() ? c.restos.includes(restoVu()) : !associe() || mesRestos().some(r => c.restos.includes(r.nom))));
let contactsAnnuaire = null, filtreAnnuaire = "";
async function pageAnnuaire(p){
  if (!session) return ecranConnexion();
  if (!contactsAnnuaire) contactsAnnuaire = lireListe("annuaire");
  const ici = () => pageOuverte === "annuaire" && ecran === "page";
  afficherAnnuaire(p);   // le cadre (titre + recherche) s'ouvre tout de suite, avec la copie gardée si on en a une
  try {
    if (!CONFIG.urlContacts) throw new Error("script");
    const avant = !!contactsAnnuaire;
    const change = await rafraichirAnnuaire();
    if (ici() && (change || !avant)) afficherAnnuaire(p);
  } catch(e) {
    if (!ici() || contactsAnnuaire) return;   // on garde la copie affichée si on en a une
    $("#annuaire-liste").innerHTML = `<div class="statut ko">⚠️ Annuaire indisponible (${e.message === "code" ? "code refusé" : "connexion ?"}).</div>
      <button type="button" class="btn sec" id="re-annuaire">Réessayer</button>`;
    $("#re-annuaire").addEventListener("click", () => pageAnnuaire(p));
  }
}
function afficherAnnuaire(p){
  if (!$("#annuaire-liste")){   // la carte et la recherche ne sont créées qu'une fois (on ne perd pas la saisie)
    app.innerHTML = `<section class="card"><h2>${esc(p.emoji + " " + p.titre)}</h2>
      <input type="search" id="annuaire-recherche" placeholder="Rechercher : plombier, Cashpad…" value="${esc(filtreAnnuaire)}" autocomplete="off"
        style="width:100%;font:inherit;font-size:16px;padding:12px 14px;border:1.5px solid transparent;border-radius:12px;background:var(--champ);min-height:48px;margin-bottom:12px">
      <div class="fiches" id="annuaire-liste"></div></section>`;
    const champ = $("#annuaire-recherche");
    champ.addEventListener("input", () => { filtreAnnuaire = champ.value; listeAnnuaire(); });
    scrollTo(0,0);
  }
  listeAnnuaire();
}
function listeAnnuaire(){
  const liste = $("#annuaire-liste"); if (!liste) return;
  const telHref = t => { const n = String(t).replace(/[^0-9+]/g, ""); return n.length >= 3 && n.length === String(t).replace(/[\s.\-]/g, "").length ? "tel:" + n : ""; };
  if (!contactsAnnuaire){ liste.innerHTML = `<div class="statut">⏳ Chargement des contacts…</div>`; return; }
  const f = filtreAnnuaire.trim().toLowerCase(), tous = contactsVus();
  const items = tous.filter(c => !f || [c.metier, c.societe, c.contact].join(" ").toLowerCase().includes(f));
  liste.innerHTML = items.length ? items.map(c => { const h = telHref(c.tel); return `<div class="fiche" style="--t:var(--c)"><div>
      <b>${esc(c.metier)}</b>${c.societe || c.contact ? `<small>${esc([c.societe, c.contact].filter(Boolean).join(" · "))}</small>` : ""}
      <small>📞 ${esc(c.tel)}${c.code ? ` · Code client : ${esc(c.code)}` : ""}</small></div>
      ${h ? `<a href="${h}" style="flex:none;border-radius:12px;background:var(--c);color:#fff;font-weight:700;padding:10px 12px;font-size:14px;text-decoration:none">Appeler</a>` : ""}</div>`; }).join("")
    : `<div class="statut">${tous.length ? "Aucun contact pour cette recherche." : "Aucun contact pour l'instant."}</div>`;
}

