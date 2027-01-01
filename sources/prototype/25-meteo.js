/* ---------- Météo du jour dans le Let's start (automatique, 01/01/2027) ----------
   Source : MET Norway (api.met.no), gratuite, sans clé, usage professionnel autorisé en citant la source (CC BY 4.0).
   Midi = 12h à 15h, soir = 19h à 23h, heure de Paris. Relue au plus une fois par heure.
   Sans réponse : rien dans le WhatsApp, et le Let's start part quand même. */
const KEY_METEO = "flash-jbg-proto-meteo";
const METEO_MOMENTS = {midi: [12, 13, 14], soir: [19, 20, 21, 22]};
let meteos = {}, meteoEnCours = {}, meteoEchec = {};   // meteos = {"lat,lon": {date, lu, midi:{t, e, txt, n}, soir:{…}}}
try { meteos = JSON.parse(localStorage.getItem(KEY_METEO)) || {}; } catch(e) {}
const lieuMeteo = resto => CONFIG.meteo.lieux[resto] || CONFIG.meteo.defaut;
function cielMeteo(code){
  const c = String(code).split("_")[0];
  if (c.includes("thunder")) return ["⛈️", "orage"];
  if (c.includes("sleet")) return ["🌨️", "neige fondue"];
  if (c.includes("snow")) return ["❄️", "neige"];
  if (c.includes("rain")){ const a = c.includes("showers"); return c.startsWith("light") ? ["🌦️", a ? "petites averses" : "pluie faible"] : c.startsWith("heavy") ? ["🌧️", a ? "fortes averses" : "forte pluie"] : ["🌧️", a ? "averses" : "pluie"]; }
  const nuit = String(code).endsWith("_night");   // pas de soleil le soir
  return {clearsky: [nuit ? "🌙" : "☀️", "ciel dégagé"], fair: [nuit ? "🌙" : "🌤️", "peu nuageux"], partlycloudy: ["⛅", "nuages et éclaircies"], cloudy: ["☁️", "couvert"], fog: ["🌫️", "brouillard"]}[c] || null;
}
function resumerMeteo(series, date, heures){
  const f = new Intl.DateTimeFormat("en-CA", {timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23"});
  const l = series.filter(s => {
    const p = Object.fromEntries(f.formatToParts(new Date(s.time)).map(x => [x.type, x.value]));
    return s.data.next_1_hours && `${p.year}-${p.month}-${p.day}` === date && heures.includes(+p.hour);
  }).map(s => ({t: s.data.instant.details.air_temperature, mm: +s.data.next_1_hours.details?.precipitation_amount || 0, code: s.data.next_1_hours.summary.symbol_code}));
  if (!l.length) return null;
  // de la pluie ou de la neige sur le créneau : c'est elle qu'on annonce ; sinon le ciel du milieu du créneau
  const pire = l.reduce((a, b) => b.mm > a.mm ? b : a), ciel = cielMeteo((pire.mm > 0 ? pire : l[Math.floor(l.length / 2)]).code);
  const t = Math.round(l.reduce((s, x) => s + x.t, 0) / l.length) || 0;
  return ciel && {t, e: ciel[0], txt: ciel[1], n: l.length};
}
const meteoDuJour = () => { const m = v.restaurant && meteos[lieuMeteo(v.restaurant)]; return m && m.date === v.date && (m.midi || m.soir) ? m : null; };
async function chargerMeteo(lieu, date){
  const a = meteos[lieu];
  if (meteoEnCours[lieu] || (a && a.date === date && Date.now() - a.lu < 3600e3) || Date.now() - (meteoEchec[lieu] || 0) < 60e3) return;
  meteoEnCours[lieu] = true;
  const stop = new AbortController(), minuteur = setTimeout(() => stop.abort(), 10e3);
  try {
    const [lat, lon] = lieu.split(",");
    const r = await fetch(`${CONFIG.meteo.url}?lat=${lat}&lon=${lon}`, {signal: stop.signal});
    if (!r.ok) throw new Error(r.status);
    const series = (await r.json()).properties.timeseries, m = {date, lu: Date.now()};
    for (const k in METEO_MOMENTS){   // créneau déjà entamé : on garde la prévision complète lue plus tôt dans la journée
      const neuf = resumerMeteo(series, date, METEO_MOMENTS[k]), vieux = a && a.date === date ? a[k] : null;
      m[k] = vieux && (!neuf || neuf.n < vieux.n) ? vieux : neuf;
    }
    meteos[lieu] = m; delete meteoEchec[lieu];
    try { localStorage.setItem(KEY_METEO, JSON.stringify(meteos)); } catch(e) {}
  } catch(e) { meteoEchec[lieu] = Date.now(); }
  clearTimeout(minuteur); delete meteoEnCours[lieu];
  majMeteo();
}
function appliquerMeteo(){
  if (type !== "start") return;
  if (v.restaurant && v.date) chargerMeteo(lieuMeteo(v.restaurant), v.date);
  const m = meteoDuJour();
  if (m) v.meteo = ["midi", "soir"].filter(k => m[k]).map(k => `${k} ${m[k].e} ${m[k].t}° ${m[k].txt}`).join(" / "); else delete v.meteo;
}
function blocMeteo(){
  if (type !== "start" || !v.restaurant) return "";
  const m = meteoDuJour();
  if (!m) return `<p class="meteo-note">${meteoEnCours[lieuMeteo(v.restaurant)] ? "Météo du jour : chargement…" : "Météo indisponible pour le moment. Le Let's start peut être envoyé sans."}</p>`;
  return `<div class="calc">${["midi", "soir"].filter(k => m[k]).map(k => `<div><span>Météo ${k}</span><b>${m[k].e} ${m[k].t}°</b><span>${esc(m[k].txt)}</span></div>`).join("")}</div>
    <p class="meteo-note">Automatique, ajoutée au message. Source : <a href="https://www.met.no/en" target="_blank" rel="noopener">MET Norway</a> (<a href="https://creativecommons.org/licenses/by/4.0/deed.fr" target="_blank" rel="noopener">CC BY 4.0</a>), prévisions résumées.</p>`;
}
// Seul le bloc météo est redessiné : le manager peut être en train d'écrire
function majMeteo(){ if (type !== "start") return; appliquerMeteo(); const z = $("#meteo"); if (z) z.innerHTML = blocMeteo(); }
