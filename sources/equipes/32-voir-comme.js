/* ---------- Siège : sélecteur « Voir comme » en haut à droite de l'accueil (15/12/2026) ----------
   Montre l'accueil tel que le voit chaque profil : siège, bureau, ou chaque restaurant (calculé depuis CONFIG). */
let vueComme = "";   // "" = siège, "bureau", ou le nom d'un restaurant
function selecteurVue(){
  const s = $("#vue-comme"), o = (val, txt) => `<option value="${esc(val)}" ${val === vueComme ? "selected" : ""}>${esc(txt)}</option>`;
  s.innerHTML = (associe() ? o("", "🏛️ Mes restaurants") : o("", "🏛️ Vue siège") + o("bureau", "🏢 Vue bureau")) + `<optgroup label="Vue restaurant">${mesRestos().map(r => o(r.nom, "🍽️ " + r.nom)).join("")}</optgroup>`;
  const b = $("#bascule-site"), reel = !associe();   // directeur (28/12) : pas de choix de restaurant, et prototype seulement si autorisé ; les associés gardent les deux (Léo 23/12)
  s.hidden = !reel && !!directeur(); b.hidden = !reel && !prototypeOuvert();
  document.querySelector("header").classList.toggle("avec-vue", !s.hidden || !b.hidden);
  etatBascule(CONFIG.prototype);
  b.title = CONFIG.prototype ? "Voir le site des équipes" : "Voir le prototype";
}
/* Interrupteur siège : passer du prototype au site des équipes (et retour) sans retaper le code, en gardant la vue choisie. */
const etatBascule = actif => $("#bascule-site").setAttribute("aria-checked", actif ? "true" : "false");   // vert = prototype
$("#bascule-site").addEventListener("click", () => {
  const cle = CONFIG.prototype ? "flash-jbg" + "-session" : ["flash-jbg", "proto", "session"].join("-");   // écrit ainsi pour rester juste sur les deux sites
  try { localStorage.setItem(cle, JSON.stringify(session)); } catch(e) {}
  const url = (CONFIG.prototype ? "../" : "prototype/") + (vueComme ? "?vue=" + encodeURIComponent(vueComme) : "");
  etatBascule(!CONFIG.prototype);
  setTimeout(() => { location.href = url; }, 280);   // le temps de voir le bouton glisser (transition de 0,2 s)
});
addEventListener("pageshow", e => { if (e.persisted) etatBascule(CONFIG.prototype); });   // retour arrière : le bouton reprend l'état du site affiché
$("#vue-comme").addEventListener("change", e => { vueComme = e.target.value; accueil(); });
const bandeauApercu = vue => `<div class="apercu-vue"><span>👁️ Aperçu : l'accueil ${vue === "bureau" ? "d'une personne du bureau" : "de " + esc(vue)}</span><button type="button" id="fin-apercu">Revenir à ma vue</button></div>`;
function brancherApercu(){ if ($("#fin-apercu")) $("#fin-apercu").addEventListener("click", () => { vueComme = ""; accueil(); }); }
function accueilBureauApercu(){   // les tuiles de bureau/ (code personnel) ; un clic ouvre l'espace Bureau
  document.documentElement.style.setProperty("--c", "#212221");
  enTete("Flash JBG · Bureau", "Espace bureau", "Mon espace", false); selecteurVue();
  app.innerHTML = bandeauApercu("bureau") + `<div class="apps">
      <button type="button" class="appli" data-b><span class="ic">✅</span><b>To-do</b><small>Tout le bureau</small></button>
      <button type="button" class="appli" data-b><span class="ic">📝</span><b>Évaluations mensuelles</b><small>Sa fiche + son équipe</small></button>
    </div><p class="aide" style="text-align:center;margin-top:12px">Avec son code personnel, une personne du bureau arrive directement ici : pas de Flash ni d'icônes des restaurants.</p>`;
  app.querySelectorAll("[data-b]").forEach(b => b.addEventListener("click", ouvrirBureau));
  brancherApercu(); scrollTo(0,0);
}

