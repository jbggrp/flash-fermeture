/* ---------- Tutoriels vidéo des Flash (30/12/2026) : une carte par Flash, la vidéo se charge et démarre seulement quand on l'ouvre ---------- */
function pageTutoriel(p){
  app.innerHTML = envoisVisibles().map(([k, e]) => { const l = p.videos.filter(x => x.envoi === k);
    return `<section class="card"><h2>${e.emoji} ${esc(e.titre)}</h2>${l.length ? l.map(x => `<details class="tuto"><summary><i>▶</i><span><b>${esc(x.titre)}</b><small>${esc(x.resume)} · ${esc(x.duree)}</small></span></summary>
      <video controls playsinline muted preload="none" poster="tutoriels/${x.fichier}.jpg" src="tutoriels/${x.fichier}.mp4"></video></details>`).join("") : `<p class="aide" style="margin:0">Vidéo à venir.</p>`}</section>`; }).join("");
  app.querySelectorAll(".tuto").forEach(d => d.addEventListener("toggle", () => {
    const film = d.querySelector("video");
    if (!d.open) return film.pause();
    app.querySelectorAll(".tuto[open]").forEach(o => { if (o !== d) o.open = false; });   // une seule vidéo à la fois
    film.currentTime = 0; film.play().catch(() => {});   // lecture refusée par le téléphone : il reste le bouton du lecteur
  }));
  scrollTo(0,0);
}

