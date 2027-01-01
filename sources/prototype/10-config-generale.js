/* =====================================================================
   CONFIGURATION — c'est ici qu'on modifie l'appli
   - restaurants : nom + couleur (la couleur change l'en-tête)
   - envois : les 4 types d'envoi (Let's start, Avant midi, Flash 16h, Flash fermeture),
     chacun avec ses rubriques, ses questions et son message WhatsApp.
   - Types de questions :
       "texte"  : réponse courte          "zone"   : réponse longue (max: nb de caractères)
       "nombre" : chiffre (min / max, unite:"€" ou "%")
       "heure"  : heure    "date" : date   "photo" : photo / capture d'écran
       "liste"  : choix du restaurant
       "boutons": boutons à choisir (options:[...]) ; si la réponse vaut
                  detailSi, un détail devient obligatoire
     demi:true       = demi-largeur (2 par ligne)
     aide:"..."      = petite phrase d'aide sous la question
     optionnel:true  = la question n'est pas obligatoire
     si: v => …      = la question n'apparaît (et n'est obligatoire) que si la condition est vraie
   - Toutes les questions affichées sont obligatoires (sauf optionnel) : on ne peut pas valider avant.
   ===================================================================== */
/* Exemples affichés dans les commentaires : on guide les managers sur ce qu'il faut raconter */
const GUIDE_COMMENTAIRE = "Ex. Service fluide, équipe souriante. Grosse affluence 12h30-13h30, 20 min d'attente au pic. Bonne interaction : beaucoup de suggestions du plat du jour. Une table d'habitués ravie du nouveau dessert.";
const GUIDE_RETOUR = "Ex. Table 12 : tartare trop salé, on a offert le café. Couple d'Anglais : « meilleur service du quartier ». Plusieurs clients trouvent l'attente longue au dessert.";
const sansOpenTable = v => v.restaurant === "La Java";   // pas d'OpenTable à la Java (Léo 11/12)
const apo = v => v.restaurant === "L'Apostrophe";   // changements demandés par Léo le 8/12 pour L'Apostrophe uniquement
const ANNULS_APO = ["remises", "offerts", "annulations", "personnels"];
const CONFIG = {
  /* Adresse du script Google (Déployer > Application Web > URL). Vide = pas d'historique. */
  urlScript: "https://script.google.com/macros/s/AKfycbx-yDm6S8iKo4OuMTIEJ0Z9W-LdEjSEbvphQORXYPnu8N2_HruP92tSlvK_9dIdnHjZ/exec",
  /* PROTOTYPE : le code d'accès et les objectifs sont lus sur le vrai script (lecture seule),
     mais les récaps ne sont PAS enregistrés dans l'historique. */
  prototype: true,
  /* 28/12 : un directeur (code personnel, un seul restaurant) n'a pas accès au prototype, sauf dans ces restaurants. */
  directeursPrototype: ["L'Apostrophe"],
  /* Script Google des demandes (groupe + achat) (version TEST : écrit dans les copies « TEST » des fichiers).
     Vide = simulation, rien n'est écrit nulle part. */
  urlGroupes: "https://script.google.com/macros/s/AKfycbyd2ngrzhQyTy7QQ1pw1TUdVkBtpBo5AqeUTxJ9fX1MznhpRD5LPY4ArdmtsBxYHHhR/exec",
  urlContacts: "https://script.google.com/macros/s/AKfycbzrkjh4VVy6Fyins4_rJrTggFrXS3i5azm1nIZ352jC36lyTNhhBjAO65myby9n0N1M/exec",   /* Contrôle : contacts à prévenir, selon le code (action contactsControle) */
  /* "" = les demandes vont dans les copies TEST ; "reel" (site des équipes) = dans les vrais fichiers des restaurants */
  baseDemandes: "",
  /* CA TTC estimé (Léo 23/12) : action « estime » du script des demandes. Déploiement séparé, pour ne pas toucher à celui des équipes. Vide = tuile cachée. */
  urlEstime: "https://script.google.com/macros/s/AKfycbzrkjh4VVy6Fyins4_rJrTggFrXS3i5azm1nIZ352jC36lyTNhhBjAO65myby9n0N1M/exec",
  /* Script Google « Flash JBG – Récapitulatif » (fiches objectifs, points hebdo, analyses en PDF, dossier Drive Pilotage JBG / 5_Recapitulatif appli).
     Vide = la page Récapitulatif affiche « bientôt disponible ». */
  /* Notifications (projet Firebase « JBG Groupe ») : clés publiques de l'appli web, rien de secret. null = bouton caché. */
  notif: {firebase: {apiKey: "AIzaSyD5v8RXGIR6EE3Jbo_kwgkzRA-I1FZ3n3c", authDomain: "jbg-groupe.firebaseapp.com", projectId: "jbg-groupe", storageBucket: "jbg-groupe.firebasestorage.app", messagingSenderId: "893659947205", appId: "1:893659947205:web:31bcea0b6d74a29df8d0ac"},
    vapid: "BB2Ae8_RPAYgF1OrjSNLGtAB2jWmlqZdFKu6poHC9Ht8OdSLRQj6hX4Yo235tkxa_00BkMGAHzTNFkHQQEGtfD4"},
  urlRecaps: "https://script.google.com/macros/s/AKfycbyOegGjQSqU8D7ebSA8xq-Aj2KFgpCbQQT14o_i5oFEjjNJuX4u5IJ4K5n9k6MiwZ_v8w/exec",
  /* Publication des objectifs et analyses par le siège (en service le 30/12). true = essai sur le prototype, sans effet pour les équipes. */
  essaiPublication: false,
  /* Tuiles de l'accueil en plus de « Flash », dans l'ordre. Sur le site des équipes : seulement ce qui est validé.
     applis = formulaires (hebdo, groupe, achat, caisse) ; pages = pages d'info (etapes, annuaire, technique).
     Les tuiles siège « Fiches hebdo » / « Fiches bureau » et le code Bureau n'existent que si urlGroupes est rempli. */
  accueil: {applis: ["hebdo", "groupe", "achat"], pages: ["recap", "administratif", "estime"]},   /* Léo 18/12 : « recap » (Objectif/Analyse) en premier = grande tuile en haut, sur toute la largeur */   /* Léo 16/12 : 🏆 Classement */   /* Léo 15/12 : feuille de caisse, annuaire, techniques de vente et technique rangés dans Administratif */
  /* Restaurants limités à certains envois (et sans aucune autre tuile). Ex. L'Apostrophe : seulement le Flash du soir (Léo 4/12). */
  envoisLimites: {"L'Apostrophe": ["fermeture"]},
  applisLimitees: {"L'Apostrophe": ["hebdo"]},   /* tuiles de l'accueil d'un restaurant limité (en plus du Flash) */
  pagesLimitees: {"L'Apostrophe": ["recap", "administratif", "estime"]},    /* pages d'info autorisées pour un restaurant limité (Léo 15/12 : Récapitulatif ; Léo 21/12 : Administratif) */
  /* Avis Google lus tout seuls (API Google Business Profile, fiches dont le siège est administrateur ; Léo 17/12) : Flash fermeture */
  avisGoogleAuto: ["Les Turbines", "La Java", "Café Ribe", "Les Romantiques", "Le Soleil d'Or", "Maison Saint-Honoré", "L'Apostrophe"],   /* Romantiques et Soleil d'Or ajoutés le 18/12, Maison Saint-Honoré le 23/12 (Léo) */
  urlAvis: "https://script.google.com/macros/s/AKfycbykkoy9ddxtOolBvOSR9JckK4GCxTQOnLegr2T1EnrxDKikzl7gz8AAO3di-dtzHqlV/exec",   /* script Google « JBG avis » (compte siège, projet Cloud JBG avis) ; vide = saisie à la main partout */
  /* Météo du jour du Let's start (automatique) : Paris pour tous, sauf les restaurants listés dans « lieux » (latitude,longitude) */
  meteo: {url: "https://api.met.no/weatherapi/locationforecast/2.0/compact", defaut: "48.86,2.34", lieux: {"L'Apostrophe": "49.25,4.03"}},
  /* Codes d'accès : vérifiés par le script Google (onglet du script « CODES_RESTO »), plus rien ici. */
  /* Restaurants retirés de l'appli pour l'instant (28/12) : leur code n'ouvre plus rien et ils n'apparaissent plus dans aucune liste.
     Rien n'est effacé (historique, fichiers, codes) : pour en remettre un, enlever son nom ici et dans VIS.retires (sources/…-bureau/32). */
  /* Nouveaux restaurants : pas encore de 🎯 MS du siège (Léo 30/12). Champ grisé et vide, rien dans WhatsApp ; se remplit tout seul dès que la MS est dans l'onglet « Objectifs ». */
  sansObjectifMs: ["Union Square"],
  restaurantsRetires: ["Les Parisiennes", "Le Grand Bleu", "Chez Lulu"],
  restaurants: [
    /* logo : image blanche détourée (dossier logos/), affichée à la place du nom en haut de l'accueil seulement ; sans logo = nom écrit */
    {nom:"Les Romantiques", couleur:"#1B3022", logo:"logos/les-romantiques.png"},
    {nom:"Maison Saint-Honoré", couleur:"#212221", logo:"logos/maison-saint-honore.png"},
    {nom:"Les Turbines", couleur:"#0B245E", logo:"logos/les-turbines.png"},
    {nom:"La Java", couleur:"#B3262D", logo:"logos/la-java.png"},
    {nom:"Féria Café", couleur:"#212221", logo:"logos/feria-cafe.png"},
    {nom:"Le Marguerite", couleur:"#3F7B67", logo:"logos/le-marguerite.png"},
    {nom:"La Casa di Alfio", couleur:"#586F5F"},
    {nom:"Le Soleil d'Or", couleur:"#3C533E", logo:"logos/le-soleil-d-or.png"},
    {nom:"Café Ribe", couleur:"#762D38"},
    {nom:"Les Parisiennes", couleur:"#005E78", logo:"logos/les-parisiennes.png"},
    {nom:"L'Apostrophe", couleur:"#191D25", logo:"logos/l-apostrophe.png"},
    {nom:"Le Grand Bleu", couleur:"#07133B"},
    {nom:"Chez Lulu", couleur:"#075373"},
    {nom:"Union Square", couleur:"#183833", logo:"logos/union-square.png"}
  ],

