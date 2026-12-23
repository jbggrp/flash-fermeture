  /* Ventes clés du flash fermeture : 3 modèles selon le restaurant (demande Léo 4/12).
     chic = sur le modèle des Romantiques, festif = sur le modèle des Turbines, touristique = sur le modèle du Café Ribe.
     Chaque ligne : id (unique, sans espace ; garder les mêmes id pour ne pas casser les colonnes du Google Sheet), emoji, label.
     type "pdj"   = plat du jour (nombre vendus + nom et prix)
     type "texte" = réponse écrite (ex. produit phare) ; sans type = un nombre */
  modeleVentes: {   /* restaurant -> modèle ; un restaurant absent d'ici = chic */
    "Les Turbines": "festif",
    "Café Ribe": "touristique",
    "L'Apostrophe": "apostrophe"
  },
  ventesCles: {
    chic: [
      {id:"aperitifs", emoji:"🫒", label:"Apéritifs"},
      {id:"eaux", emoji:"💧", label:"Eaux"},
      {id:"pintes", emoji:"🍻", label:"Doubles / pintes"},
      {id:"desserts", emoji:"🍰", label:"Desserts"},
      {id:"champagne", emoji:"🥂", label:"Coupes de champagne"},
      {id:"digestifs", emoji:"🥃", label:"Digestifs"},
      {id:"vins", emoji:"🍾", label:"Bouteilles vin / champagne"},
      {id:"pdj", emoji:"🥘", label:"Plat du jour", type:"pdj"},
      {id:"phare", emoji:"⭐", label:"Produit phare du resto", type:"texte"}
    ],
    festif: [
      {id:"aperitifs", emoji:"🫒", label:"Apéritifs"},
      {id:"eaux_plates", emoji:"💧", label:"Eaux plates"},
      {id:"doubles", emoji:"🍻", label:"Doubles"},
      {id:"crepes", emoji:"🥞", label:"Crêpes"},
      {id:"desserts", emoji:"🍰", label:"Desserts"},
      {id:"digestifs", emoji:"🥃", label:"Digestifs"},
      {id:"tapas", emoji:"🧆", label:"Tapas"},
      {id:"cocktail_xl", emoji:"🍸", label:"Cocktail XL"},
      {id:"vin_chaud", emoji:"🍷", label:"Vin chaud"},
      {id:"champagne", emoji:"🥂", label:"Coupes de champagne"},
      {id:"vins", emoji:"🍾", label:"Bouteilles vin / champagne"},
      {id:"pdj", emoji:"🥘", label:"Plat du jour", type:"pdj"}
    ],
    /* L'Apostrophe : comme chic, mais bouteilles de vin et de champagne séparées (Léo 4/12) */
    apostrophe: [   /* Léo 8/12 : « Doubles / pintes » → Bières (même colonne « pintes »), + crêpes / gaufres, + verres de vin */
      {id:"aperitifs", emoji:"🫒", label:"Apéritifs"},
      {id:"eaux", emoji:"💧", label:"Eaux"},
      {id:"pintes", emoji:"🍺", label:"Bières"},
      {id:"desserts", emoji:"🍰", label:"Desserts"},
      {id:"crepes", emoji:"🥞", label:"Crêpes / gaufres"},
      {id:"champagne", emoji:"🥂", label:"Coupes de champagne"},
      {id:"digestifs", emoji:"🥃", label:"Digestifs"},
      {id:"verres_vin", emoji:"🍷", label:"Verres de vin"},
      {id:"vins", emoji:"🍷", label:"Bouteilles de vin"},
      {id:"bouteilles_champagne", emoji:"🍾", label:"Bouteilles de champagne"},
      {id:"pdj", emoji:"🥘", label:"Plat du jour", type:"pdj"},
      {id:"phare", emoji:"⭐", label:"Produit phare du resto", type:"texte"}
    ],
    /* PROPOSITION à valider par Léo (liste du Café Ribe) */
    touristique: [
      {id:"aperitifs", emoji:"🫒", label:"Apéritifs"},
      {id:"eaux", emoji:"💧", label:"Eaux"},
      {id:"pintes", emoji:"🍻", label:"Doubles / pintes"},
      {id:"champagne", emoji:"🥂", label:"Coupes de champagne"},
      {id:"vins", emoji:"🍾", label:"Bouteilles vin / champagne"},
      {id:"formules", emoji:"🍽️", label:"Formules / menus"},
      {id:"desserts", emoji:"🍰", label:"Desserts"},
      {id:"cafes_gourmands", emoji:"☕", label:"Cafés gourmands"},
      {id:"digestifs", emoji:"🥃", label:"Digestifs"},
      {id:"pdj", emoji:"🥘", label:"Plat du jour", type:"pdj"},
      {id:"phare", emoji:"⭐", label:"Produit phare du resto", type:"texte"}
    ]
  },

