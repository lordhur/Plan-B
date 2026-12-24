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

    // Mise à jour SANS réinstaller l'application : à chaque chargement et à
    // chaque retour au premier plan (onglet ou WebView), on compare l'identifiant
    // de build — s'il a changé, une recharge unique sert la dernière version.
    const checkBuild = async () => {
      try {
        const res = await fetch('/api/build-id', { cache: 'no-store' })
        if (!res.ok) return
        const { id } = (await res.json()) as { id?: string }
        if (!id) return
        const known = localStorage.getItem('planb_build')
        localStorage.setItem('planb_build', id)
        if (known && known !== id) {
          const last = Number(sessionStorage.getItem('planb_build_reload') || 0)
          if (Date.now() - last < 60_000) return // anti-boucle
          sessionStorage.setItem('planb_build_reload', String(Date.now()))
          window.location.reload()
        }
      } catch {
        /* hors ligne : on réessaiera au prochain retour */
      }
    }
    void checkBuild()
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void checkBuild()
    })
  }, [])

  return null
}
