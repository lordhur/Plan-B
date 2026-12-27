'use client'

import { usePathname } from 'next/navigation'
import { useLayoutEffect, useState } from 'react'

import { Navbar } from '@/components/layout/Navbar'
import { AuroraBackground } from '@/components/common/AuroraBackground'
import { pageSlideState } from '@/lib/pageSlide'
import { cn } from '@/lib/utils'

/**
 * Layout des pages d'authentification — carte centrée.
 * (spec client) La BARRE DE NAVIGATION COMPLÈTE (logo, onglets, connexion)
 * est affichée ici aussi : sur ordinateur, la page « Profil » non connecté
 * (redirigée vers Connexion) garde la navigation du site.
 * GLISSÉ LATÉRAL : ouvert depuis un onglet (ex. Profil → Connexion), la page
 * entre par la DROITE. Arrivée directe (lien) : aucune animation.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [dir, setDir] = useState<'none' | 'right' | 'left'>('none')

  useLayoutEffect(() => {
    // L'onglet d'où l'utilisateur vient est publié par MainShell : la page
    // d'authentification arrive toujours « depuis la droite » (onglet Profil).
    setDir(pageSlideState.lastTab >= 0 ? 'right' : 'none')
  }, [pathname])

  return (
    <div className="relative flex min-h-screen flex-col">
      <AuroraBackground />
      <Navbar />
      {/* La barre d'onglets du bas est globale (layout racine) : on réserve sa
          hauteur pour que la carte reste cliquable ; en haut, la hauteur réelle
          de la Navbar est publiée dans --nav-h par la Navbar elle-même. */}
      <main
        className="flex flex-1 items-start justify-center px-4 pb-[calc(4rem+var(--bottom-nav-h,0px))] sm:items-center md:pb-16"
        style={{ paddingTop: 'var(--nav-h, 4.5rem)' }}
      >
        {/* Clé = route : Connexion ↔ Inscription rejouent le glissé. */}
        <div key={pathname} className={cn('w-full max-w-md', dir === 'right' && 'page-in-right')}>
          {children}
        </div>
      </main>
    </div>
  )
}
