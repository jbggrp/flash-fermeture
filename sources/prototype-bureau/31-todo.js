/* ---------- To-do : liste personnelle (prototype : gardée sur cet appareil) ---------- */
const cleTodo = () => "flash-jbg-proto-todo-" + (session ? session.nom : "");
function todos(){ try { return JSON.parse(localStorage.getItem(cleTodo())) || []; } catch(e) { return []; } }
function sauverTodos(l){ try { localStorage.setItem(cleTodo(), JSON.stringify(l)); } catch(e) {} }
function ecranPrive(titre, quoi){   // « Voir comme » : ce qui reste sur le téléphone de la personne
  ecran = "todo"; barre(false); enTete(titre, session.comme.nom, "Consultation seulement", "← Bureau");
  app.innerHTML = `<section class="card"><p class="intro" style="margin:0">📱 ${quoi} sont gardées sur son propre téléphone : le siège ne peut pas les lire d'ici.</p></section>`; scrollTo(0, 0);
}
function ecranTodo(){
  if (session.comme) return ecranPrive("✅ To-do", "Ses tâches");
  ecran = "todo"; barre(false);
  enTete("✅ To-do", session.nom, "Ma liste de choses à faire", "← Bureau");
  const l = todos(), a = l.filter(x => !x.fait), f = l.filter(x => x.fait);
  const ligne = x => `<li class="${x.fait ? "fait" : ""}"><input type="checkbox" data-t="${esc(x.id)}" ${x.fait ? "checked" : ""} aria-label="Fait"><span>${esc(x.t)}${x.pour ? `<small>Pour le ${esc(dateFr(x.pour + "T12:00"))}</small>` : ""}</span><button type="button" data-sup="${esc(x.id)}" aria-label="Supprimer">🗑️</button></li>`;
  app.innerHTML = `<section class="card"><h2>➕ Ajouter</h2>
      <form class="todo-ajout" id="todo-form"><input type="text" id="todo-t" placeholder="Ex. Appeler le fournisseur de vin" maxlength="200" autocomplete="off"><button type="submit">Ajouter</button></form>
      <div style="margin-top:8px"><label class="intro" for="todo-pour" style="display:block;margin:0 0 4px">Pour quand ? (facultatif)</label><input type="date" id="todo-pour"></div></section>
    <section class="card"><h2>📋 À faire <span class="etat">${a.length}</span></h2>${a.length ? `<ul class="todos">${a.map(ligne).join("")}</ul>` : `<p class="intro" style="margin:0">Rien à faire pour l'instant 👍</p>`}</section>
    ${f.length ? `<section class="card"><h2>✔️ Fait <span class="etat ok">${f.length}</span></h2><ul class="todos">${f.map(ligne).join("")}</ul><button type="button" class="lien" id="todo-vider">Effacer les tâches faites</button></section>` : ""}
    <p class="intro" style="text-align:center">📱 La liste est gardée sur ce téléphone.</p>`;
  $("#todo-form").addEventListener("submit", e => { e.preventDefault(); const t = $("#todo-t").value.trim(); if (!t) return;
    const l = todos(); l.unshift({id: Date.now().toString(36), t, pour: $("#todo-pour").value || "", fait: false}); sauverTodos(l); ecranTodo(); $("#todo-t").focus(); });
  app.querySelectorAll("[data-t]").forEach(c => c.addEventListener("change", () => { const l = todos(), x = l.find(y => y.id === c.dataset.t); if (x) x.fait = c.checked; sauverTodos(l); ecranTodo(); }));
  app.querySelectorAll("[data-sup]").forEach(b => b.addEventListener("click", () => { sauverTodos(todos().filter(y => y.id !== b.dataset.sup)); ecranTodo(); }));
  if ($("#todo-vider")) $("#todo-vider").addEventListener("click", () => { sauverTodos(todos().filter(y => !y.fait)); ecranTodo(); });
  scrollTo(0, 0);
}

