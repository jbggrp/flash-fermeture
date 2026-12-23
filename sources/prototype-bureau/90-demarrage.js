/* ---------- Démarrage ---------- */
function iso(d){ return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0"); }
const vers = location.hash.slice(1);
if (!session) location.replace("../");
else if (vers === "visite" && voitVisite()){ visiteDepuis = "siege"; ecranVisite(); }
else if (vers === "visites" && voitVisite()) ecranVisites();
else accueil();
}
