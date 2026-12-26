'use client'

import { usePathname } from 'next/navigation'
import { useLayoutEffect, useState } from 'react'

import { Logo } from '@/components/common/Logo'
import { AuroraBackground } from '@/components/common/AuroraBackground'
import { pageSlideState } from '@/lib/pageSlide'
import { cn } from '@/lib/utils'

/**
 * Layout des pages d'authentification — carte centrée.
 * GLISSÉ LATÉRAL (spec client) : ouvert depuis un onglet (ex. Profil non
 * connecté → Connexion), la page entre par la DROITE — comme si elle était
 * à droite de l'onglet actuel. Arrivée directe (lien) : aucune animation.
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
      <header className="flex justify-center p-6">
        <Logo />
      </header>
      {/* La barre d'onglets du bas est désormais globale (layout racine) :
          on réserve sa hauteur pour que la carte reste cliquable. */}
      <main className="flex flex-1 items-start justify-center px-4 pb-[calc(4rem+var(--bottom-nav-h,0px))] sm:items-center md:pb-16">
        {/* Clé = route : Connexion ↔ Inscription rejouent le glissé. */}
        <div key={pathname} className={cn('w-full max-w-md', dir === 'right' && 'page-in-right')}>
          {children}
        </div>
      </main>
    </div>
  )
}
