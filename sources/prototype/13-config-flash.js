  /* Questions posées en haut de chaque envoi */
  infos: [
    {id:"restaurant", label:"Restaurant", type:"liste"},
    {id:"date", label:"Date", type:"date", demi:true},
    {id:"manager", label:"Manager", type:"texte", placeholder:"Prénom", demi:true}
  ],

  envois: {
    /* photosAvant:true = on envoie d'abord les photos, puis le message, qui arrive juste sous la dernière photo */
    start: {titre:"Let's start", emoji:"🚀", resume:"À l'ouverture : cibles du jour + photos", message: msgStart, photosAvant:true,
      /* photos exigées (demande Léo 8/12) : formulaire bloqué sans elles, 2 photos différentes, et le message ne peut pas partir sans les photos */
      photosObligatoires:["ph_match","ph_exterieur"], sections:[
      /* 🎯 = objectif (le mot « objectif » n'est plus écrit). D'abord CA du jour et MS du jour, la MS du mois en dessous */
      {titre:"🎯 Cibles du jour", champs:[
        {id:"objectif", label:"🎯 CA TTC du jour", type:"nombre", unite:"€", demi:true},
        {id:"obj_ms_jour", label:"🎯 MS du jour", type:"nombre", unite:"%", max:100, demi:true, aide:"Pensez à vérifier sur Combo le CA à réaliser pour atteindre cet objectif."},
        {id:"obj_ms", label:"🎯 MS du mois", type:"nombre", unite:"%", max:100, optionnel: v => sansObjMs(v)}
      ]},
      {titre:"📸 Photos", champs:[
        {id:"ph_match", label:"Feuille de match", type:"photo"},
        {id:"ph_exterieur", label:"Présentation extérieure", type:"photo"},
        {id:"ph_autre", label:"Autre photo", type:"photo", optionnel:true, aide:"Ce que tu veux montrer en plus"}
      ]}
    ]},

    midi: {titre:"Avant midi", emoji:"☀️", resume:"CA de 7h à 12h + ardoise du jour", message: msgMidi, photosAvant:true, sections:[
      {titre:"💰 Chiffres", champs:[
        {id:"ca_matin", label:"CA de 7h à 12h TTC", type:"nombre", unite:"€"}
      ]},
      {titre:"📸 Photo", champs:[
        {id:"ph_ardoise", label:"Ardoise plats du jour", type:"photo"}
      ]}
    ]},

    flash16: {titre:"Flash 16h", emoji:"🕓", resume:"Le condensé du midi", message: msg16, sections:[
      {titre:"💰 Le midi", calc:true, champs:[
        {id:"ca_midi", label:"CA midi TTC", type:"nombre", unite:"€"},
        {id:"cv_midi", label:"Couverts midi", type:"nombre", demi:true},
        {id:"ticket", label:"TM TTC", type:"nombre", unite:"€", demi:true, aide:"Ticket moyen"},
        {id:"cm", label:"CM TTC", type:"nombre", unite:"€", aide:"Couvert moyen, celui indiqué dans Cashpad"},
        {id:"grp_ca", label:"Groupes TTC", type:"nombre", unite:"€", demi:true, aide:"0 si aucun"},
        {id:"grp_pax", label:"Groupes (pax)", type:"nombre", demi:true},
        {id:"gocity", label:"Go City", type:"nombre", aide:"Nombre de clients Go City, 0 si aucun", si: v => !apo(v)},
        {id:"emp_plats", label:"🥡 Vente à emporter : plats", type:"nombre", demi:true, si: v => ["Les Turbines","La Java"].includes(v.restaurant)},
        {id:"emp_desserts", label:"🥡 Vente à emporter : desserts", type:"nombre", demi:true, si: v => ["Les Turbines","La Java"].includes(v.restaurant)},
        {id:"comm16", label:"Commentaire", type:"zone", max:600, placeholder:GUIDE_COMMENTAIRE, aide:"Détaille : style de service, affluence, interaction client, retours clients…"}
      ]}
    ]},

    fermeture: {titre:"Flash fermeture", emoji:"🔒", resume:"Le récap complet du soir", message: msgFermeture, sections:[
      {titre:"💰 Chiffres", calc:true, champs:[
        {id:"ca_midi", label:"CA midi TTC", type:"nombre", unite:"€", demi:true},
        {id:"ca_soir", label:"CA soir TTC", type:"nombre", unite:"€", demi:true},
        {id:"objectif", label:"🎯 CA TTC du jour", type:"nombre", unite:"€"},
        {id:"obj_pourquoi", label:"Pourquoi le 🎯 CA n'est pas atteint", type:"zone", max:250, placeholder:"Météo, groupe annulé, manque de personnel…",
          si: v => ["objectif","ca_midi","ca_soir"].every(k => String(v[k] ?? "").trim() !== "") && (+v.ca_midi || 0) + (+v.ca_soir || 0) < +v.objectif},
        /* L'Apostrophe (Léo 8/12) : pas de CA cumulé ni de 🎯 cumulé (calculés dans le Sheet, onglet « CA cumulé »), pas de Go City, pas de Traqfood ; remises / offerts / annulations / personnels à la place de « Annulations / offerts ».
           1re ligne : les réels (CA cumulé, MS) ; 2e ligne : les 🎯 (demande Léo 4/12 : MS et 🎯 cumulé inversés) */
        {id:"ca_cumul", label:"CA cumulé du mois TTC", type:"nombre", unite:"€", demi:true, aide:"Du 1er à aujourd'hui inclus (Cashpad)", si: v => !apo(v)},
        {id:"ms", label:"MS", type:"nombre", unite:"%", max:100, demi:true},
        {id:"obj_cumul", label:"🎯 CA cumulé du mois TTC", type:"nombre", unite:"€", demi:true, si: v => !apo(v)},
        {id:"obj_ms", label:"🎯 MS", type:"nombre", unite:"%", max:100, demi:true, optionnel: v => sansObjMs(v)},
        {id:"cv_midi", label:"Couverts midi", type:"nombre", demi:true},
        {id:"cv_soir", label:"Couverts soir", type:"nombre", demi:true},
        {id:"cm_midi", label:"CM midi TTC", type:"nombre", unite:"€", demi:true, aide:"Couvert moyen (Cashpad)"},
        {id:"cm_soir", label:"CM soir TTC", type:"nombre", unite:"€", demi:true, aide:"Couvert moyen (Cashpad)"},
        {id:"ticket_midi", label:"TM midi TTC", type:"nombre", unite:"€", demi:true, aide:"Ticket moyen"},
        {id:"ticket_soir", label:"TM soir TTC", type:"nombre", unite:"€", demi:true, aide:"Ticket moyen"},
        {id:"grp_ca", label:"Groupes TTC", type:"nombre", unite:"€", demi:true, aide:"0 si aucun"},
        {id:"grp_pax", label:"Groupes (pax)", type:"nombre", demi:true},
        {id:"gocity", label:"Go City", type:"nombre", aide:"Nombre de clients Go City, 0 si aucun", si: v => !apo(v)}
      ]},
      {titre:"🛒 Ventes clés", ventes:true, champs:[]},  /* la liste vient de ventesCles ci-dessous */
      {titre:"📝 Service", champs:[
        {id:"midi", label:"Midi", type:"zone", max:600, placeholder:GUIDE_COMMENTAIRE, aide:"Détaille : style de service, affluence, interaction client…"},
        {id:"soir", label:"Soir", type:"zone", max:400, placeholder:GUIDE_COMMENTAIRE, aide:"Détaille : style de service, affluence, interaction client…"},
        {id:"event", label:"Événement / météo", type:"texte"},
        {id:"ruptures", label:"Ruptures", type:"boutons", options:["RAS","À signaler"], detailSi:"À signaler", detailLabel:"Quels produits"},
        {id:"reclam", label:"Réclamations", type:"boutons", options:["RAS","À signaler"], detailSi:"À signaler", detailLabel:"Que s'est-il passé"},
        {id:"retour_client", label:"Retour client", type:"zone", max:400, placeholder:GUIDE_RETOUR, aide:"Ce qu'ils ont dit, sur quoi (plat, service, attente, ambiance, prix), et ce que tu as fait"},
        {id:"maint", label:"Maintenance", type:"boutons", options:["RAS","À signaler"], detailSi:"À signaler", detailLabel:"Quel problème"},
        {id:"g_nb", label:"Nouveaux avis Google", type:"nombre", demi:true, aide:"Reçus aujourd'hui (pas le total)"},
        {id:"g_note", label:"Note Google ★", type:"nombre", max:5, demi:true},
        {id:"t_nb", label:"Nombre d'avis Trip", type:"nombre", demi:true},
        {id:"t_note", label:"Note Trip ★", type:"nombre", max:5, demi:true},
        /* La Java n'a pas OpenTable (Léo 11/12) : pas d'avis OpenTable */
        {id:"o_nb", label:"Nombre d'avis OpenTable", type:"nombre", demi:true, si: v => !sansOpenTable(v)},
        {id:"o_note", label:"Note OpenTable ★", type:"nombre", max:5, demi:true, si: v => !sansOpenTable(v)}
      ]},
      {titre:"👥 Social", champs:[
        {id:"retards", label:"Retards", type:"boutons", options:["RAS","À signaler"], detailSi:"À signaler", detailLabel:"Prénoms des retardataires"},
        {id:"absences", label:"Absences", type:"boutons", options:["RAS","À signaler"], detailSi:"À signaler", detailLabel:"Prénoms des absents"},
        {id:"brief_1", label:"Briefing : point 1", type:"texte"},
        {id:"brief_2", label:"Briefing : point 2", type:"texte"},
        {id:"brief_3", label:"Briefing : point 3", type:"texte"},
        {id:"focus_theme", label:"Focus vente : thème", type:"texte", demi:true, placeholder:"Ex. cocktail du mois"},
        {id:"focus_chiffre", label:"Focus vente : chiffre", type:"nombre", demi:true, aide:"Nombre vendus"},
        {id:"nettoyage", label:"Nettoyage du jour", type:"texte", placeholder:"Ce qui a été nettoyé aujourd'hui"}
      ]},
      {titre:"✅ Contrôles", champs:[
        {id:"combo", label:"Combo", type:"boutons", options:["✅","❌"], detailSi:"❌", detailLabel:"Pourquoi"},
        {id:"caisse", label:"Caisse", type:"boutons", options:["✅","❌"], detailSi:"❌", detailLabel:"Pourquoi"},
        {id:"ecart", label:"Écart de caisse", type:"nombre", unite:"€", min:-100000, aide:"0 si aucun écart"},
        {id:"ecart_just", label:"Justification de l'écart", type:"texte", placeholder:"D'où vient l'écart", si: v => String(v.ecart ?? "").trim() !== "" && +v.ecart !== 0},
        {id:"annul", label:"Annulations / offerts", type:"nombre", unite:"€", aide:"Montant total, 0 si aucun", si: v => !apo(v)},
        {id:"annul_just", label:"Justification des annulations / offerts", type:"texte", placeholder:"Quoi et pourquoi", si: v => !apo(v) && +v.annul > 0},
        /* L'Apostrophe : 4 montants séparés (nouvelles colonnes du Sheet) */
        {id:"remises", label:"Remises", type:"nombre", unite:"€", demi:true, aide:"0 si aucune", si: apo},
        {id:"offerts", label:"Offerts", type:"nombre", unite:"€", demi:true, aide:"0 si aucun", si: apo},
        {id:"annulations", label:"Annulations", type:"nombre", unite:"€", demi:true, aide:"0 si aucune", si: apo},
        {id:"personnels", label:"Personnels", type:"nombre", unite:"€", demi:true, aide:"Conso du personnel (café, verre de fin de service…), 0 si aucune", si: apo},
        {id:"annul_detail", label:"Justification remises / offerts / annulations / personnels", type:"texte", placeholder:"Quoi et pourquoi", si: v => apo(v) && ANNULS_APO.some(k => +v[k] > 0)},
        {id:"traqfood", label:"Traqfood", type:"boutons", options:["✅","❌"], detailSi:"❌", detailLabel:"Pourquoi", si: v => !apo(v)},
        {id:"traqfood_photo", label:"Capture Traqfood", type:"photo", galerie:true, si: v => !apo(v) && v.traqfood?.r === "✅"},
        {id:"fin_cuisine", label:"Fin cuisine", type:"heure", demi:true},
        {id:"h_fermeture", label:"Fermeture", type:"heure", demi:true},
        {id:"fermeture", label:"Fermeture", type:"boutons", options:["RAS","Problème"], detailSi:"Problème", detailLabel:"Quel problème"}
      ]}
    ]}
  },

