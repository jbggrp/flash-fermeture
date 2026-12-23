/* Techniques de vente : 2 versions (avec phrases FR / EN, ou l'essentiel), au choix par un bouton */
let versionEtapes = "";
function pageEtapes(p){
  const v = p.versions.find(x => x.id === versionEtapes) || p.versions[0]; versionEtapes = v.id;
  const ins = t => esc(t).replace(/ ([?!:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0"); // pas de « ? » seul en début de ligne
  const phrase = (dr, txt, lg) => txt ? `<p class="phr" lang="${lg}"><i>${dr}</i>${lg === "fr" ? ins(txt) : esc(txt)}</p>` : "";
  app.innerHTML = `<section class="card"><h2>${esc(p.emoji + " " + p.titre)}</h2>${p.intro ? `<p class="aide" style="margin:-8px 0 14px">${esc(p.intro)}</p>` : ""}
      ${p.versions.length > 1 ? `<div class="seg seg-etapes" style="margin-bottom:14px">${p.versions.map(x => `<button type="button" data-v="${x.id}" class="${x.id === v.id ? "on" : ""}">${esc(x.titre)}</button>`).join("")}</div>` : ""}
      <ol class="etapes">${v.etapes.map(e => `<li><b>${ins(e.t)}</b><div>${e.note ? `<p class="note">${ins(e.note)}</p>` : ""}${phrase("🇫🇷", e.fr, "fr")}${phrase("🇬🇧", e.en, "en")}</div></li>`).join("")}</ol></section>`;
  app.querySelectorAll(".seg-etapes button").forEach(bt => bt.addEventListener("click", () => { versionEtapes = bt.dataset.v; pageEtapes(p); }));
  scrollTo(0,0);
}

