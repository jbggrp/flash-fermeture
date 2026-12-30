  /* Point hebdo : le directeur remplit la fiche « Point hebdo » et l'appli en fait un PDF
     (même mise en page que la fiche Word). Rien n'est envoyé : le PDF est partagé ou téléchargé. */
  hebdo: {titre:"Point hebdo", emoji:"📋", message: msgHebdo,
    restaurants: ["Les Romantiques","Maison Saint-Honoré","Les Turbines","La Java","Féria Café","Le Marguerite","La Casa di Alfio","Le Soleil d'Or","Café Ribe","Les Parisiennes","L'Apostrophe","Le Grand Bleu","Chez Lulu","Union Square"],   /* tous les restaurants (Léo 9/12) ; CA cumulé du mois sous le plan d'action : L'Apostrophe seulement */
    infos: [
      {id:"restaurant", label:"Restaurant", type:"liste"},
      {id:"debut", label:"Du", type:"dateLibre", demi:true},
      {id:"fin", label:"Au", type:"dateLibre", demi:true},
      {id:"manager", label:"Prénom", type:"texte", placeholder:"Ton prénom"}
    ],
    sections: [
      {titre:"🎯 Produit à pousser", champs:[
        {id:"produit", label:"Produit à pousser cette semaine", type:"texte", placeholder:"Eau, apéritif, champagne…"}
      ]},
      {titre:"1. Les 3 faits marquants", champs:[
        {id:"fait1", label:"Fait marquant 1", type:"texte", placeholder:"Bonne ou mauvaise nouvelle, événement, visite…"},
        {id:"fait2", label:"Fait marquant 2", type:"texte"},
        {id:"fait3", label:"Fait marquant 3", type:"texte"}
      ]},
      {titre:"2. L'équipe & les clients", champs:[
        {id:"planning", label:"Planning & présence", type:"boutons", options:["RAS","À signaler"], detailSi:"À signaler", detailLabel:"Quoi ? (une phrase courte)", aide:"Absences, retards, arrêts…"},
        {id:"ambiance", label:"Ambiance & motivation", type:"boutons", options:["RAS","À signaler"], detailSi:"À signaler", detailLabel:"Quoi ? (une phrase courte)", aide:"Tensions, bonnes initiatives"},
        {id:"qualite", label:"Qualité & retours clients", type:"boutons", options:["RAS","À signaler"], detailSi:"À signaler", detailLabel:"Quoi ? (une phrase courte)", aide:"Plats, attente, service"},
        {id:"form_sujet", label:"Formation de la semaine : sujet", type:"texte", demi:true, placeholder:"Vente, vins, carte…", optionnel:true},
        {id:"form_qui", label:"Formation : qui", type:"texte", demi:true, optionnel:true},
        {id:"serv_nom", label:"Serveur(se) de la semaine", type:"texte", demi:true, placeholder:"Nom"},
        {id:"serv_pourquoi", label:"Pourquoi", type:"texte", demi:true, placeholder:"CA, doubles, challenge"}
      ]},
      {titre:"3. Opérations & hygiène", champs:[
        {id:"avoirs", label:"Avoirs fournisseurs", type:"boutons", options:["RAS","À signaler"], detailSi:"À signaler", detailLabel:"Quoi ? (une phrase courte)", aide:"Non conforme, cassé, refusé…"},
        {id:"incidents", label:"Incidents", type:"boutons", options:["RAS","À signaler"], detailSi:"À signaler", detailLabel:"Quoi ? (une phrase courte)", aide:"Vol, casse, dégât des eaux, blessure…"},
        {id:"hygiene", label:"Hygiène cuisine (PMS)", type:"boutons", options:["OK","À corriger"], detailSi:"À corriger", detailLabel:"Quoi ? (une phrase courte)", aide:"Étiquettes, T°, nettoyage"},
        {id:"proprete", label:"Propreté salle", type:"boutons", options:["OK","À corriger"], detailSi:"À corriger", detailLabel:"Quoi ? (une phrase courte)", aide:"Tables, sols, toilettes, terrasse"},
        {id:"point_hygiene", label:"Point hygiène à surveiller cette semaine", type:"texte"}
      ]},
      {titre:"4. Travaux", champs:[
        {id:"trav_faits", label:"Faits", type:"zone", max:300, placeholder:"Écris « Rien » s'il n'y a rien"},
        {id:"trav_cours", label:"En cours", type:"zone", max:300, placeholder:"Écris « Rien » s'il n'y a rien"},
        {id:"trav_prevoir", label:"À prévoir", type:"zone", max:300, placeholder:"Écris « Rien » s'il n'y a rien"}
      ]},
      /* seule l'action 1 est obligatoire (quoi, qui, pour quand) ; pour les suivantes, « qui » et « pour quand » apparaissent dès que « quoi » est rempli, en facultatif (décision Léo 4/12 : un facultatif ne bloque jamais) */
      {titre:"5. Plan d'action", cumul:true, champs:[   /* cumul : CA cumulé du mois + 🎯 sous l'analyse (L'Apostrophe seulement, automatique) */
        ...[1,2,3,4,5].flatMap(n => {
          const ecrite = v => n === 1 || String(v[`pa${n}_quoi`] ?? "").trim() !== "";
          return [
            {id:`pa${n}_quoi`, label:`Action ${n} : quoi ?`, type:"texte", optionnel: n > 1},
            {id:`pa${n}_qui`, label:"Qui ?", type:"texte", demi:true, si: ecrite, optionnel: n > 1},
            {id:`pa${n}_quand`, label:"Pour quand ?", type:"jour", demi:true, si: ecrite, optionnel: n > 1}];
        }),
        /* analyse obligatoire (demande Léo 4/12) : obliger l'équipe à expliquer ses chiffres et à chercher des idées */
        {id:"analyse", label:"Analyse CA / MS de la semaine", type:"zone", max:600,
          placeholder:"Pourquoi le CA ou la MS est positif ou négatif ? Quelles actions pour améliorer le CA ou la MS ?",
          aide:"Obligatoire : explique les chiffres (météo, groupes, planning, ventes…) et donne au moins une idée pour faire mieux."}
      ]},
      {titre:"6. À venir & idées", champs:[
        /* au moins une date à venir et une idée ; les lignes 2 et 3 sont entièrement facultatives (même à moitié remplies, elles ne bloquent pas) */
        ...[1,2,3].flatMap(n => [
            {id:`av${n}_date`, label:`À venir ${n} : date`, type:"jour", demi:true, optionnel: n > 1},
            {id:`av${n}_quoi`, label:"Quoi ?", type:"texte", demi:true, optionnel: n > 1, placeholder: n === 1 ? "Événement, groupe, contrôle…" : ""}]),
        ...[1,2,3].map(n => ({id:`idee${n}`, label:`Idée, question ou suggestion ${n}`, type:"texte", optionnel: n > 1}))
      ]}
    ]
  },

