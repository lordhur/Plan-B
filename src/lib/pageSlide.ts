/**
 * ÉTAT PARTAGÉ DU GLISSÉ DE PAGE — MainShell y publie l'index de l'onglet
 * d'où l'utilisateur part ; les pages hors onglets (Connexion, Inscription,
 * Vérification) le lisent pour jouer la même animation de glissé latéral
 * (la page de connexion « appartient » à l'onglet Profil, le plus à droite).
 */
export const pageSlideState: { lastTab: number } = { lastTab: -1 }
