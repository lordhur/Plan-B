'use client'

import { usePathname } from 'next/navigation'
import { useLayoutEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils'
import { pageSlideState } from '@/lib/pageSlide'
import { Footer } from './Footer'

/**
 * Coquille du contenu principal.
 *
 * - Réserve en haut la hauteur exacte de la barre de navigation fixe (`--nav-h`).
 * - En mode « messagerie » (conversation privée, chat d'événement), masque le
 *   pied de page et laisse la conversation occuper toute la fenêtre : la zone
 *   de saisie reste collée en bas de l'écran et reste visible.
 * - GLISSÉ LATÉRAL entre les pages (spec client) : si l'onglet voulu est à
 *   DROITE de l'onglet actuel, la page entre par la droite (et inversement).
 */

/** Ordre des onglets de la barre du bas (gauche → droite). */
const TAB_ORDER = ['/community', '/events', '/', '/messages', '/profile']

/** Index de l'onglet d'une route (-1 si hors onglets). */
function tabIndex(pathname: string | null | undefined): number {
  if (!pathname) return -1
  if (pathname === '/') return 2
  const i = TAB_ORDER.findIndex((base) => base !== '/' && pathname.startsWith(base))
  return i
}

export function MainShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const immersive = /^\/(messages\/[^/]+|events\/[^/]+\/chat)\/?$/.test(pathname ?? '')

  // Direction du glissé : comparée à l'onglet PRÉCÉDENT (mémorisé).
  const prevTab = useRef<number>(tabIndex(pathname))
  const [dir, setDir] = useState<'none' | 'right' | 'left'>('none')

  useLayoutEffect(() => {
    const next = tabIndex(pathname)
    const prev = prevTab.current
    if (next !== prev) {
      setDir(prev >= 0 && next >= 0 ? (next > prev ? 'right' : 'left') : 'none')
      prevTab.current = next
      // Publié pour les pages hors onglets (Connexion…) : elles rejouent le
      // même glissé en partant de l'onglet d'où l'utilisateur vient.
      pageSlideState.lastTab = next
    }
  }, [pathname])

  const animClass = dir === 'right' ? 'page-in-right' : dir === 'left' ? 'page-in-left' : undefined

  return (
    <div className="flex flex-1 flex-col pb-[var(--bottom-nav-h,0px)] md:pb-0">
      <div
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col"
        style={{ paddingTop: 'var(--nav-h, 4.5rem)' }}
      >
        {/* Rappel e-mail : SUPPRIMÉ ici (spec client) — chaque page concernée
            (profil, vérification) affiche son propre encart plus discret. */}
        <main
          id="main"
          className={
            immersive ? 'flex min-h-0 w-full flex-1 flex-col' : 'w-full min-w-0 flex-1 px-4 py-6'
          }
        >
          {/* Clé = route : la page se remonte à chaque navigation et joue
              l'animation de glissé dans le bon sens. */}
          <div
            key={pathname}
            className={cn(
              immersive ? 'flex min-h-0 w-full flex-1 flex-col' : 'w-full min-w-0 flex-1',
              animClass,
            )}
          >
            {children}
          </div>
        </main>
      </div>
      {!immersive && <Footer />}
    </div>
  )
}
