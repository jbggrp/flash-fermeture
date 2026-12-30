  /* Demande de groupe : s'ajoute en bas du fichier « Demandes Groupes – <restaurant> » (colonnes A à L).
     restaurants : ceux concernés (les autres ne voient pas la tuile). */
  groupe: {titre:"Demande groupe", emoji:"👥", message: msgGroupe, fichier:"Demandes Groupes",
    restaurants: ["Les Romantiques","Maison Saint-Honoré","Les Turbines","La Java","Féria Café","Le Marguerite","La Casa di Alfio","Le Soleil d'Or","Café Ribe","Les Parisiennes","Union Square"],
    infos: [
      {id:"restaurant", label:"Restaurant", type:"liste"},
      {id:"date", label:"Date de la demande", type:"date"}
    ],
    sections: [
      {titre:"📞 Le client", champs:[
        {id:"contact", label:"Contacté par", type:"boutons", options:["Passage","Téléphone","Mail"], optionnel:true},
        {id:"nom", label:"Nom Prénom", type:"texte", placeholder:"Ex. Julie Martin"},
        {id:"tel", label:"Téléphone", type:"tel", placeholder:"06 00 00 00 00", demi:true},
        {id:"mail", label:"Mail", type:"mail", placeholder:"client@exemple.fr", demi:true, optionnel:true},
        {id:"societe", label:"Groupe / société", type:"texte", placeholder:"Ex. Société X, anniversaire de Léa…", optionnel:true}
      ]},
      {titre:"📅 L'événement", groupe:true, champs:[
        {id:"date_event", label:"Date de l'event", type:"jour", demi:true},
        {id:"horaire", label:"Horaire", type:"heure", demi:true},
        {id:"pax", label:"Nombre de participants", type:"nombre", min:1, demi:true, optionnel:true},
        {id:"budget", label:"Budget / pax TTC", type:"nombre", unite:"€", demi:true, optionnel:true},
        {id:"commentaire", label:"Commentaire", type:"zone", max:500, optionnel:true, placeholder:"Anniversaire, salle VIP, menu, cocktail, acompte…"}
      ]}
    ]
  },

  /* Demande d'achat (produit) : s'ajoute en bas du fichier « Demandes Produits – <restaurant> » (colonnes B à I ;
     le N° en colonne A se met tout seul ; les colonnes « achats » J à L sont remplies par le siège). */
  achat: {titre:"Demande d'achat", emoji:"🛒", message: msgAchat, fichier:"Demandes Produits",
    restaurants: ["Les Romantiques","Maison Saint-Honoré","Les Turbines","La Java","Féria Café","Le Marguerite","La Casa di Alfio","Le Soleil d'Or","Café Ribe","Les Parisiennes","Union Square"],
    infos: [
      {id:"restaurant", label:"Restaurant", type:"liste"},
      {id:"date", label:"Date de la demande", type:"date"}
    ],
    sections: [
      {titre:"🛒 Le produit", champs:[
        {id:"chef", label:"Demandé par (chef)", type:"texte", placeholder:"Prénom"},
        {id:"plat", label:"Plat concerné", type:"texte", placeholder:"Ex. Burrata, pesto, tomates"},
        {id:"produit", label:"Produit demandé", type:"texte", placeholder:"Ex. Burrata 125 g"},
        {id:"precisions", label:"Précisions (qualité, origine, calibre, marque…)", type:"zone", max:300},
        {id:"volume", label:"Volume estimé / semaine", type:"texte", placeholder:"Ex. 40 pièces, 5 kg"},
        {id:"urgence", label:"Urgence", type:"boutons", options:["Haute","Normale","Basse"]},
        {id:"commentaire", label:"Commentaire", type:"zone", max:300, optionnel:true}
      ]}
    ]
  },

