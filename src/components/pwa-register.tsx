'use client'

import { useEffect } from 'react'

/**
 * Enregistre le Service Worker généré par next-pwa (production uniquement)
 * et MISE À JOUR AUTOMATIQUE (spec) : dès qu'une nouvelle version est prête,
 * la page se recharge une seule fois pour la servir — sans intervention.
 * Un garde-fou (60 s) évite toute boucle de rechargements.
 */
export function PWARegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return
    if (process.env.NODE_ENV !== 'production') return

    const watch = (sw: ServiceWorker) => {
      sw.addEventListener('statechange', () => {
        // « installed » + contrôleur existant = version plus récente en attente.
        if (sw.state !== 'installed' || !navigator.serviceWorker.controller) return
        const last = Number(sessionStorage.getItem('planb_sw_reloaded') || 0)
        if (Date.now() - last < 60_000) return // anti-boucle
        sessionStorage.setItem('planb_sw_reloaded', String(Date.now()))
        setTimeout(() => window.location.reload(), 600)
      })
    }

    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        if (registration.installing) watch(registration.installing)
        registration.addEventListener('updatefound', () => {
          if (registration.installing) watch(registration.installing)
        })
      })
      .catch((err) => console.error('[PWA] Échec enregistrement SW :', err))
  }, [])

  return null
}
