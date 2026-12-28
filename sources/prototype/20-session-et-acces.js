
{
const $ = s => document.querySelector(s);
const app = $("#app");
const KEY = "flash-jbg-proto-brouillons";
let champs = [], sections = [], choixResto = false, type = null, v = {};
const photos = {};   // photos : gardées le temps de la saisie (pas dans le brouillon)
let brouillons = {};
try {
  brouillons = JSON.parse(localStorage.getItem(KEY)) || {};
  if (!brouillons.fermeture){ const o = JSON.parse(localStorage.getItem("flash-jbg-proto-brouillon-v3")); if (o) brouillons.fermeture = o; }
} catch(e) { brouillons = {}; }
Object.values(brouillons).forEach(b => { if (b && estRetire(b.restaurant)) b.restaurant = ""; });   // brouillon d'un restaurant retiré : à choisir de nouveau

/* Code personnel « Bureau » déjà tapé sur cet appareil : on va directement dans l'espace Bureau */
try { const bs = JSON.parse(localStorage.getItem("flash-jbg-proto-bureau")); if (CONFIG.urlGroupes && bs && !bs.depuisSiege) location.replace("bureau/"); } catch(e) {}
let session = null;   // {h, resto} : restaurant ouvert par le code
try { session = JSON.parse(localStorage.getItem("flash-jbg-proto-session")); } catch(e) {}
if (!session || !session.c || !session.resto || accesRetire(session.resto)) session = null;   // {c: code, resto}
/* Accès associé (Léo 21/12) : un code personnel qui fait « comme le siège », mais seulement pour ses restaurants.
   Le script principal renvoie alors restaurant = "@Nom:Resto 1|Resto 2|…" (les autres scripts filtrent de la même façon). */
const siegeReel = () => !!session && session.resto === "*";
const acces = () => siegeReel() && vueQui && vueQui.acces ? vueQui.acces : String(session.resto);   // siège : accès de l'associé regardé dans « Voir comme »
const associe = () => !!session && acces().charAt(0) === "@";
const nomAssocie = () => associe() ? acces().slice(1).split(":")[0] : "";
const mesRestos = () => !associe() ? CONFIG.restaurants : CONFIG.restaurants.filter(r => acces().slice(acces().indexOf(":") + 1).split("|").includes(r.nom));
/* Directeur (28/12) : code personnel d'un seul restaurant. Son restaurant est choisi d'office partout. "" = pas un directeur. */
const directeur = () => associe() && mesRestos().length === 1 ? mesRestos()[0].nom : "";
const prototypeOuvert = () => !directeur() || CONFIG.directeursPrototype.includes(directeur());
const verrouille = () => session && session.resto !== "*" && !associe();
/* Restaurant « vu » : celui du code, ou celui choisi par le siège dans « Voir comme » (Léo 18/12 : tout s'ouvre alors comme avec le code du restaurant). "" = vue siège. */
const restoVu = () => !session ? "" : verrouille() ? session.resto : vueComme || directeur();
/* Directeur sans accès au prototype : envoyé sur le site des équipes, déjà connecté. */
function versEquipes(){
  if (!session || siegeReel() || prototypeOuvert()) return false;
  try { localStorage.setItem("flash-jbg-session", JSON.stringify(session)); localStorage.removeItem("flash-jbg-proto-session"); } catch(e) {}
  session = null; location.replace("../" + location.search); return true;
}
versEquipes();

