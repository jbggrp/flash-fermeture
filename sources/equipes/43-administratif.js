/* ---------- Administratif (15/12/2026) : dossiers Fiches de poste + Hygiène. Contenu dans CONFIG.pages, rien à charger : ouverture immédiate ---------- */
let ficheOuverte = "", ongletHygiene = "hygiene";
function pageAdministratif(p){
  const resto = restoVu();   // aperçu siège : mêmes règles que le restaurant
  const appliOk = t => CONFIG[t] && (!resto || demandeOuverte(t, resto));
  app.innerHTML = `${vueComme && !verrouille() ? bandeauApercu(vueComme) : ""}<div class="apps">${p.dossiers.map(k => {
      if (k.startsWith("app:")){ const t = k.slice(4); return appliOk(t) ? `<button type="button" class="appli" data-app="${t}"><span class="ic">${CONFIG[t].emoji}</span><b>${esc(CONFIG[t].titre)}</b></button>` : ""; }
      const d = CONFIG.pages[k]; return d ? `<button type="button" class="appli" data-page="${k}"><span class="ic">${d.emoji}</span><b>${esc(d.titre)}</b>${d.resume ? `<small>${esc(d.resume)}</small>` : ""}</button>` : "";
    }).join("")}</div>`;
  brancherApercu();
  app.querySelectorAll("[data-page]").forEach(b => b.addEventListener("click", () => { ficheOuverte = ""; recVue = ""; ecranPage(b.dataset.page); }));
  app.querySelectorAll("[data-app]").forEach(b => b.addEventListener("click", () => ouvrir(b.dataset.app)));
  scrollTo(0,0);
}
function pagePostes(p){
  const f = p.fiches.find(x => x.id === ficheOuverte);
  const emoR = {Salle: "🍷", Bar: "🍸", Accueil: "🛎️", Cuisine: "🔥"}, nbT = x => x.blocs.reduce((n, b) => n + b.l.length, 0);
  if (!f){
    const rayons = [...new Set(p.fiches.map(x => x.rayon))];
    app.innerHTML = `<section class="card"><p class="aide" style="margin:0">Chaque fiche donne les tâches du poste. Passage au poste suivant validé à partir de 70 % de tâches « acquis » ou « presque acquis » (entretien, avenant, période probatoire d'un mois).</p></section>`
      + rayons.map(r => `<section class="card"><h2>${emoR[r] || "📋"} ${esc(r)}</h2><div class="envois">
      ${p.fiches.filter(x => x.rayon === r).map(x => `<button type="button" class="envoi" data-fiche="${x.id}"><span class="e">${x.emoji}</span>
        <span><b>${esc(x.titre)}</b><small>${x.vide ? "Fiche à compléter" : esc(nbT(x) + " tâches" + (x.socle ? " en plus du poste précédent" : ""))}</small></span></button>`).join("")}</div></section>`).join("");
    app.querySelectorAll("[data-fiche]").forEach(b => b.addEventListener("click", () => { ficheOuverte = b.dataset.fiche; ecranPage("postes"); }));
    return scrollTo(0,0);
  }
  enTete("📋 Fiche de poste", f.titre, f.rayon, "← Fiches de poste");
  if (f.vide){ app.innerHTML = `<section class="card"><h2>${esc(f.emoji + " " + f.titre)}</h2><div class="statut">🚧 Fiche en cours de rédaction.</div></section>`; return scrollTo(0,0); }
  const bloc = b => `<section class="card"><h2>${esc(b.t)}${b.o ? ` <span class="ad-oblig">obligatoire</span>` : ""}</h2><ul class="ad-liste">${b.l.map(x => `<li>${esc(x)}</li>`).join("")}</ul>${b.note ? `<p class="note" style="margin:12px 0 0">⚠️ ${esc(b.note)}</p>` : ""}</section>`;
  app.innerHTML = `<section class="card"><h2>${esc(f.emoji + " " + f.titre)}</h2>
      ${(f.infos || []).map(([k, val]) => `<p class="ad-info"><span>${esc(k)}</span>${esc(val)}</p>`).join("")}
      ${f.piliers ? `<p class="aide" style="margin:10px 0 6px">Les 5 piliers</p><div class="ad-piliers">${f.piliers.map(x => `<span>${esc(x)}</span>`).join("")}</div>` : ""}
      ${f.socle ? `<p class="aide" style="margin:12px 0 0">ℹ️ ${esc(f.socle)}</p>` : ""}</section>
    ${f.blocs.map(bloc).join("")}
`;
  scrollTo(0,0);
}
function pageHygiene(p){
  const seg = `<div class="seg seg-etapes" style="margin-bottom:14px">${p.onglets.map(o => `<button type="button" data-o="${o.id}" class="${o.id === ongletHygiene ? "on" : ""}">${esc(o.titre)}</button>`).join("")}</div>`;
  let corps = "";
  if (ongletHygiene === "hygiene"){
    const liste = (titre, l) => l.length ? `<p class="aide" style="margin:10px 0 4px">${titre}</p><ul class="ad-liste">${l.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
    corps = `<section class="card"><h2>🧼 Contrôle d'hygiène (DDPP)</h2>
        <p class="aide" style="margin:-6px 0 0">Ce que le contrôleur peut demander ou regarder. Chaque restaurant est différent : ce qui ne vous concerne pas (pas de cellule, pas de friteuse…) ne sera pas demandé.</p></section>
      ${p.rubriques.map(r => `<section class="card"><h2>${esc(r.e + " " + r.t)}</h2>${liste("📄 Documents à présenter", r.d)}${liste("👀 Regardé sur place", r.v)}</section>`).join("")}`;
  } else {
    corps = `<section class="card"><h2>🏛️ Contrôle URSSAF & inspection du travail</h2><p class="aide" style="margin:-6px 0 12px">Les documents qui peuvent être demandés le jour du contrôle.</p>
      <ol class="etapes">${p.urssaf.map(u => `<li><b>${esc(u.t)}</b><div><p class="ad-doc">${esc(u.d)}</p></div></li>`).join("")}</ol></section>`;
  }
  app.innerHTML = seg + corps;
  app.querySelectorAll(".seg-etapes button").forEach(bt => bt.addEventListener("click", () => { ongletHygiene = bt.dataset.o; pageHygiene(p); }));
  scrollTo(0,0);
}

