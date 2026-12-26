'use client'

import { useEffect } from 'react'

/**
 * Enregistre le Service Worker généré par next-pwa (production uniquement).
 *
 * (spec client) PLUS AUCUN RECHARGEMENT AUTOMATIQUE : les recharges surprises
 * (retour au premier plan, changement de build, réseau qui coupe) faisaient
 * « revenir en arrière » les pages et perdaient la position de l'utilisateur.
 * Désormais :
 *  - le nouveau Service Worker prend la main tout seul (skipWaiting +
 *    clientsClaim côté Workbox) ;
 *  - les pages sont servies « réseau d'abord » → chaque navigation obtient la
 *    version fraîche ;
 *  - la mise à jour s'applique donc à la navigation suivante, sans jamais
 *    interrompre la page en cours.
 */
export function PWARegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return
    if (process.env.NODE_ENV !== 'production') return

    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.error('[PWA] Échec enregistrement SW :', err)
    })
  }, [])

  return null
}
