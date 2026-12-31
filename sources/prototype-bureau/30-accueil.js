/* ---------- Accueil : mon dossier ---------- */
const ETATS = {"": ["À remplir", ""], "brouillon": ["En cours", "en"], "envoyée": ["Prête pour le responsable", "en"], "finalisée": ["✓ PDF créé", "ok"]};
// Avancement : 2 parties par fiche (la personne, puis son responsable) → 0/2, 1/2, 2/2
const partiesFaites = st => (st === "finalisée" ? 2 : st === "envoyée" ? 1 : 0) + "/2";
const pastille = st => `<span class="etat p${partiesFaites(st)[0]}">${partiesFaites(st)}</span>`;   // en couleur : seulement pour les mois d'une personne (rouge 0/2, orange 1/2, vert 2/2)
const pastilleEtat = (st, moi) => { const [t, c] = etatPour(st, moi); return `<span class="etat ${c}">${partiesFaites(st)}</span><small>${esc(t)}</small>`; };
const etatPour = (st, moi) => st === "envoyée" && !moi ? (session && profil().siege ? ["Chez le responsable", "en"] : ["À compléter par toi", "en"]) : st === "envoyée" ? ["Envoyée ✓", "ok"] : (ETATS[st] || ETATS[""]);
// Évaluations mensuelles pas encore ouvertes pour ces postes : la tuile revient toute seule à cette date (heure de Paris). Même liste dans 32-voir-comme.js
const EVALS_DES = {"sal-chef": "2027-01-20"};
const voitEvals = () => aujourdhuiParis() >= (EVALS_DES[profil().fiche] || "");
/* ---------- Accueil Bureau : 2 tuiles (To-do, Évaluations mensuelles) ---------- */
function accueil(){
  if (!session) return deconnecter();
  ecran = "accueil"; barre(false); cible = null; modif = false; afficherStatut("");
  if (session.depuisSiege) { document.querySelector('meta[name=theme-color]').content = "#212221"; document.documentElement.style.setProperty("--c", "#212221"); }
  if (session.comme) enTete("👁️ Aperçu · Bureau", session.comme.nom, "Consultation seulement", "← Accueil");
  else if (session.depuisSiege) enTete("🏢 Bureau", "Groupe JBG", "Espace bureau", "← Accueil");
  else enTete("Flash JBG · Bureau", session.nom, "Mon espace", false);
  const reste = session.comme ? 0 : todos().filter(x => !x.fait).length;
  app.innerHTML = `<div class="apps">
      <button type="button" class="appli" id="t-todo"><span class="ic">✅</span><b>To-do</b><small>${session.comme ? "Sa liste personnelle" : reste ? reste + " à faire" : "Rien en attente"}</small></button>
      ${voitEvals() ? `<button type="button" class="appli" id="t-evals"><span class="ic">📝</span><b>Évaluations mensuelles</b></button>` : ""}
      ${voitAchat() ? `<button type="button" class="appli" id="t-achat"><span class="ic">🛒</span><b>Demande d'achat</b><small>Tous les restaurants</small></button>` : ""}
      ${voitVisite() ? `<button type="button" class="appli" id="t-vis"><span class="ic">🔍</span><b>Visite restaurant</b><small>Checklist état du restaurant</small></button>` : ""}
    </div>${session.depuisSiege ? "" : `<button type="button" class="lien" id="deco">Se déconnecter</button>`}`;
  $("#t-todo").addEventListener("click", ecranTodo);
  if ($("#t-evals")) $("#t-evals").addEventListener("click", () => evaluations());
  if ($("#t-achat")) $("#t-achat").addEventListener("click", ecranAchat);
  if ($("#t-vis")) $("#t-vis").addEventListener("click", () => { if (session.comme) return ecranPrive("🔍 Visite restaurant", "Ses checklists de visite"); visite = null; visiteDepuis = ""; ecranVisite(); });
  if ($("#deco")) $("#deco").addEventListener("click", deconnecter);
  scrollTo(0, 0);
}

