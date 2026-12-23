/* =====================================================================
   CONFIGURATION — les fiches mensuelles du bureau (modèles PDF du Drive)
   - communs         : objectifs communs des fiches APPRENTIS (« Objectifs mensuels »)
   - communsSalarie  : objectifs communs des fiches SALARIÉS (« Suivi mensuel », évaluées par le directeur d'exploitation)
   - postes  : titre de la fiche et objectifs métier de chaque poste (salarie: true = fiche salarié)
     Le code du poste se met dans la colonne « Fiche » de l'onglet Utilisateurs du fichier Bureau
     Dans un objectif, « ___ » = un chiffre fixé par le tuteur (case à remplir)
   ===================================================================== */
const CONFIG = {
  /* PROTOTYPE : script Google de TEST (écrit seulement dans le dossier Drive « Applications prototype »). */
  urlScript: "https://script.google.com/macros/s/AKfycbyd2ngrzhQyTy7QQ1pw1TUdVkBtpBo5AqeUTxJ9fX1MznhpRD5LPY4ArdmtsBxYHHhR/exec",
  communs: [
    ["Assiduité", "être présent et à l'heure sur tous les jours en entreprise du mois, et prévenir le tuteur à l'avance en cas d'absence ou de retard."],
    ["Délais", "rendre tous les travaux demandés dans les délais fixés, sans relance."],
    ["Fiabilité", "vérifier son travail avant envoi : aucun document rendu avec une erreur de chiffre ou un oubli important."],
    ["Autonomie et initiative", "avancer sur ses missions sans attendre les consignes et proposer au moins une amélioration dans le mois."],
    ["Communication", "faire chaque semaine un point avec le tuteur sur l'avancement, les difficultés et les priorités."],
    ["Savoir-être avec les équipes", "représenter le siège avec respect et exemplarité auprès des équipes des restaurants."],
    ["Amélioration avec l'IA", "utiliser l'IA pour améliorer ou automatiser ses tâches."]
  ],
  communsSalarie: [
    ["Fiabilité", "rendre un travail vérifié, sans erreur de chiffre ni oubli important."],
    ["Délais", "tenir toutes les échéances fixées dans le mois, sans relance."],
    ["Communication", "informer le directeur d'exploitation de l'avancement, des difficultés et des priorités, par écrit quand c'est utile."],
    ["Relation avec les restaurants", "garder une attitude professionnelle et réactive avec les directeurs et les équipes."],
    ["Autonomie et initiative", "avancer sur ses missions sans attendre les consignes et proposer au moins une amélioration dans le mois."]
  ],
  postes: {
    dirx: {titre: "Directeur(trice) d'exploitation", metier: [
      ["Analyse hebdomadaire", "chaque lundi, analyser les chiffres de la semaine de chaque restaurant (CA, couverts, couvert moyen, écart par rapport à l'objectif) à partir des exports Cashpad."],
      ["Analyse mensuelle", "en début de mois, analyser les résultats du mois écoulé de chaque restaurant par rapport aux objectifs et au N-1 (ou au mois précédent), en expliquant les principaux écarts."],
      ["Fiches objectifs", "préparer les fiches objectifs du mois suivant (PowerPoint et note directeur), dans les délais et sans erreur."],
      ["Visites et check-lists", "après chaque visite de restaurant, envoyer la check-list de l'établissement complétée correctement, avec un retour d'analyse."],
      ["Projets et procédures", "faire avancer au moins un projet du groupe (ouverture, harmonisation des catégories Cashpad, procédures, nouvelle carte) et en présenter l'avancement au tuteur."],
      ["Suivi des process", "suivre l'application des process mis en place dans les restaurants et remonter les écarts au tuteur."]
    ]},
    rh: {titre: "Ressources Humaines", metier: [
      ["Embauches", "réaliser toutes les DPAE avant la prise de poste et faire signer les contrats et avenants du mois dans les délais légaux."],
      ["Dossiers salariés", "tenir à jour les dossiers salariés et le registre du personnel : aucun dossier incomplet en fin de mois."],
      ["Périodes d'essai et échéances", "suivre les fins de période d'essai, de CDD et les visites médicales, et alerter le directeur concerné au moins 15 jours avant chaque échéance."],
      ["Arrêts maladie et mutuelle", "traiter chaque arrêt maladie dès réception (attestation de salaire, IJSS, prise en compte en paie) et faire les affiliations, dispenses et sorties mutuelle de tous les mouvements du mois."],
      ["Combo au quotidien", "vérifier chaque semaine les plannings, pointages et fiches de présence dans Combo et faire corriger les anomalies par les restaurants."],
      ["Plannings des directeurs et paie", "contrôler les plannings des directeurs et les éléments variables (absences, heures supplémentaires, primes) avant l'envoi de la paie, sans oubli."],
      ["Recrutement et intégration", "pour chaque besoin des restaurants, publier l'annonce, présélectionner les candidats, organiser les entretiens et préparer l'arrivée du nouveau salarié."],
      ["Sorties", "préparer les documents de fin de contrat (solde de tout compte, attestations) de toutes les sorties du mois."]
    ]},
    cga: {titre: "Contrôleur(se) de gestion et Achats", metier: [
      ["Tableaux de bord", "mettre à jour les tableaux de bord de chaque restaurant (CA, marges, coût matière, MS), sans erreur de saisie."],
      ["Analyse des écarts", "analyser les écarts du mois (budget / réalisé, N / N-1) et expliquer les principales variations."],
      ["Clôture", "préparer la clôture du mois : dossiers complets dans Pennylane et relance des pièces manquantes jusqu'à leur réception."],
      ["Anomalies", "signaler chaque anomalie détectée, proposer une correction et suivre sa résolution."],
      ["Fiches techniques", "mettre à jour les fiches techniques (recettes, portions, rendements) et le coût par plat des nouveautés et des produits dont le prix a changé."],
      ["Factures et litiges", "rapprocher factures, bons de livraison et commandes et traiter tous les litiges fournisseurs du mois."],
      ["Prix et fournisseurs", "suivre la mercuriale, signaler les hausses de prix et avancer sur au moins une consultation ou négociation fournisseur."],
      ["Inventaires", "suivre les inventaires de fin de mois et expliquer les écarts de stock."],
      ["Outils", "utiliser Yokitup, Cashpad et Pennylane en autonomie, et former ou dépanner les équipes terrain qui rencontrent des difficultés sur ces outils."],
      ["Demandes des restaurants", "prendre en charge les demandes du mois (sourcing, besoins achats), les prioriser, relancer les interlocuteurs et tenir les équipes informées jusqu'à leur résolution."]
    ]},
    com: {titre: "Commercial(e)", metier: [
      ["Prospection", "contacter au moins ___ nouveaux prospects dans le mois (entreprises, groupes, privatisations, événements)."],
      ["Demandes entrantes", "répondre à toutes les demandes entrantes sous 24 h ouvrées."],
      ["Devis", "envoyer un devis clair et complet pour chaque demande qualifiée."],
      ["Transformation", "relancer chaque devis non signé et obtenir au moins ___ devis signés dans le mois."],
      ["Chiffre d'affaires", "atteindre ___ € de CA événementiel sur le mois."],
      ["Organisation des événements", "transmettre aux restaurants toutes les informations des événements confirmés au plus tard 7 jours avant la date."],
      ["Suivi client", "tenir à jour le fichier clients et prospects et recueillir un retour client après chaque événement."],
      ["Visibilité", "proposer au moins une action de communication ou un partenariat dans le mois."]
    ]},
    /* ----- Fiches salariés (Suivi mensuel) ----- */
    "sal-ad": {salarie: true, titre: "Assistante de direction", metier: [
      ["Paiements et virements", "exécuter à la bonne date et sans erreur les salaires et les factures validées par le contrôle de gestion."],
      ["Trésorerie des restaurants", "approvisionner à temps les comptes des restaurants et alerter la direction en cas de besoin."],
      ["Paie", "vérifier les éléments de paie avec le responsable des ressources humaines avant leur envoi."],
      ["Suivi des caisses", "relever chaque semaine les erreurs et écarts de caisse des restaurants (Cashpad, Sunday) et suivre leur correction avec les directeurs."],
      ["Contrats et assurances", "tenir à jour et classer les contrats, assurances et autorisations de chaque restaurant, sans échéance oubliée."],
      ["Assistance de la direction", "organiser agendas et réunions, envoyer le compte rendu du point du lundi et relancer les tâches du siège avant échéance."],
      ["Administratif des restaurants", "tenir à jour les accès (banque, Cashpad, Sunday) et traiter les demandes des directeurs sous ___ jours."],
      ["Ouvertures", "préparer à temps l'administratif de chaque ouverture (banque, accès, contrats, assurances, CRT, clés)."]
    ]},
    "sal-rh": {salarie: true, titre: "Responsable des ressources humaines", metier: [
      ["Contrôle des embauches", "vérifier pour chaque embauche le contrat, la DPAE et les documents dans Combo, et relancer les directeurs en cas d'oubli."],
      ["Entrées et sorties", "traiter attestations, fins de contrat et soldes de tout compte dans les délais légaux."],
      ["Combo et présence", "faire renseigner absences, congés, arrêts et visites médicales, et obtenir la signature des fiches de présence."],
      ["Paie", "transmettre au cabinet des variables vérifiées avec l'assistante de direction et contrôler les bulletins."],
      ["Informations légales", "vérifier toute information à valeur légale avant transmission aux salariés, aux organismes ou au cabinet de paie."],
      ["Conformité", "tenir à jour affichage, registres, DUERP, mutuelle et formations obligatoires."],
      ["Recrutement", "pourvoir les postes ouverts sous ___ jours, y compris les équipes des ouvertures, et appliquer le parcours d'intégration."],
      ["Turnover", "suivre les départs du mois par restaurant, en expliquer les causes et proposer au moins une action de fidélisation."],
      ["Outils et référentiels", "faire avancer Combo, les fiches de poste, les procédures internes ou le livret d'accueil, et former les managers."],
      ["Accompagnement des managers", "conseiller les directeurs sur les sujets disciplinaires et sociaux, et suivre chaque situation jusqu'à sa résolution."],
      ["Tutorat", "faire un point chaque semaine avec l'apprentie et lui confier au moins une tâche en autonomie."]
    ]},
    "sal-chef": {salarie: true, titre: "Chef exécutif", metier: [
      ["Passages en cuisine", "passer au moins ___ fois dans chaque cuisine et faire un retour écrit au chef et au directeur après chaque passage."],
      ["Régularité", "vérifier le respect des recettes, du dressage et des portions."],
      ["Hygiène et HACCP", "contrôler les relevés Traqfood (températures, traçabilité) et faire corriger chaque point relevé."],
      ["Fiches techniques", "tenir à jour dans Yokitup les fiches techniques de chaque plat, avec le responsable achats."],
      ["Cartes et menus groupe", "faire avancer les évolutions de carte prévues et les menus groupe avec le commercial."],
      ["Coût matière", "analyser avec le responsable achats les écarts de coût matière et mettre en place une action corrective."],
      ["Équipes cuisine", "former les équipes aux recettes et aux standards et suivre les recrutements de chefs en cours."],
      ["Ouvertures", "préparer la carte et former l'équipe cuisine des ouvertures selon le planning."]
    ]},
    "sal-com": {salarie: true, titre: "Commercial", metier: [
      ["Chiffre d'affaires", "signer ___ € de chiffre d'affaires groupes et événements dans le mois."],
      ["Prospection", "contacter au moins ___ nouveaux clients (entreprises, agences, organisateurs) et suivre les plateformes partenaires."],
      ["HubSpot", "tenir à jour chaque contact, relance et opportunité."],
      ["Devis", "répondre à chaque demande sous ___ heures, établir les devis dans Pennylane et les relancer jusqu'à décision."],
      ["Paiements des groupes", "encaisser tous les acomptes et soldes, sans impayé."],
      ["Lien avec les restaurants", "saisir chaque événement dans Digichef ou OpenTable avec toutes les informations et recueillir le retour après l'événement."],
      ["Offre groupe", "tenir à jour les menus groupe avec les chefs et organiser les shootings photo en attendant le marketing."],
      ["Reims et ouvertures", "faire le point avec la commerciale de Reims et préparer le volet commercial des ouvertures du mois."]
    ]}
  }
};
const NOTES = ["Atteint", "Partiel", "Non atteint"];
const APPRECIATIONS = ["Insuffisant", "À améliorer", "Conforme aux attentes", "Au-delà des attentes"];
const APPRECIATIONS_SALARIE = ["Non satisfaisant", "À améliorer", "Satisfaisant", "Très satisfaisant"];
const MOIS = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
/* ======================= fin de la configuration ======================= */
