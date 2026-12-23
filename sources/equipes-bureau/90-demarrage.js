/* ---------- Démarrage ---------- */
function iso(d){ return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0"); }
if (!session) location.replace("../");
else if (location.hash === "#visite" && voitVisite()){ visiteDepuis = "siege"; ecranVisite(); }
else accueil();
}
