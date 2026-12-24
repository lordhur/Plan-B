'use client'

import { ArrowRight, LogIn, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useLayoutEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { useCurrentUser } from '@/lib/session'
import { useLang } from '@/lib/i18n'
import { syncGeoFromStorage, useLocationFilter } from '@/lib/locationFilter'
import { Button } from '@/components/ui/button'
import { FranceMap } from '@/components/map/FranceMap'
import { FeedPage } from '@/components/home/FeedPage'

/**
 * VRAIE PAGE D'ACCUEIL (visiteurs non connectés) — présentation et la carte
 * des plans (région → département → ville). Les membres y accèdent aussi
 * via /welcome (bouton du fil).
 *
 * Spec mobile (APK) :
 *  - la carte est la PREMIÈRE page (zone à choisir) ; une fois validée, on
 *    est déjà sur l'accueil → la carte disparaît avec une animation ;
 *  - pas de barre de navigation en bas tant que la carte est à l'écran
 *    (`data-mapview` sur <html>) ; elle réapparaît avec une animation à
 *    l'arrivée sur l'accueil ;
 *  - vue unique sans défilement (hauteur calée sur le chrome du site).
 */
type MapPhase = 'pending' | 'shown' | 'leaving' | 'gone'

export function LandingPage() {
  const { t } = useLang()
  const { isAuthenticated, isLoading } = useCurrentUser()
  const router = useRouter()
  const pathname = usePathname()
  const [phase, setPhase] = useState<MapPhase>('pending')

  // La carte n'apparaît qu'une fois sur l'accueil : si une zone est déjà
  // validée, on est directement à l'accueil. Sur /welcome, elle s'affiche
  // toujours (bouton « Voir la carte » du fil).
  useLayoutEffect(() => {
    syncGeoFromStorage()
    const hasZone = useLocationFilter.getState().filter !== null
    const isWelcome = window.location.pathname === '/welcome'
    setPhase(!isWelcome && hasZone ? 'gone' : 'shown')
  }, [])

  // Barre du bas masquée tant que la carte est là ; elle est réaffichée
  // (avec animation CSS) dès l'arrivée sur l'accueil.
  useLayoutEffect(() => {
    if (phase === 'pending') return
    const root = document.documentElement
    root.dataset.mapview = phase === 'shown' || phase === 'leaving' ? '1' : '0'
    return () => {
      // Au démontage (retour au fil / changement de page) : l'accueil suivant
      // réaffiche la barre avec son animation.
      root.dataset.mapview = '0'
    }
  }, [phase])

  const finishValidate = () => {
    if (pathname === '/') {
      // Déjà sur l'accueil : on enlève la carte sur place, en animation.
      setPhase('leaving')
      window.setTimeout(() => setPhase('gone'), 320)
    } else {
      // /welcome → page d'accueil réelle (le fil pour les membres ; la zone
      // mémorisée empêche la carte de se rouvrir).
      router.push('/')
    }
  }

  const mapVisible = phase === 'shown' || phase === 'leaving'

  // Zone déjà validée → l'accueil RÉEL est le fil d'actualité (plans de la
  // zone, fiches de présentation, dernière activité) — consultable sans
  // compte ; les actions (postuler, répondre) demandent l'inscription.
  if (phase === 'gone') {
    return (
      <div className="landing-arrive">
        <FeedPage />
      </div>
    )
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-var(--nav-h,4.5rem)-var(--bottom-nav-h,0px)-3rem)] max-w-5xl flex-col overflow-hidden">
      {/* Présentation compacte */}
      <section className="flex-none rounded-3xl border border-border bg-card/70 px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary-600">
              Plan B
            </p>
            <h1 className="mt-0.5 line-clamp-2 text-base font-extrabold tracking-tight sm:text-xl">
              {t('landing_baseline')}
            </h1>
            <p className="mt-1 hidden max-w-2xl text-sm text-fg-muted sm:block">
              {t('landing_sub')}
            </p>
          </div>
          {!isLoading && (
            <div className="flex flex-wrap gap-2">
              {!isAuthenticated ? (
                <>
                  <Button asChild size="sm">
                    <Link href="/register">
                      <Sparkles className="h-4 w-4" aria-hidden />
                      {t('feed_create_account')}
                    </Link>
                  </Button>
                  <Button asChild variant="secondary" size="sm">
                    <Link href="/login">
                      <LogIn className="h-4 w-4" aria-hidden />
                      {t('auth_login_title')}
                    </Link>
                  </Button>
                </>
              ) : (
                <Button asChild size="sm">
                  <Link href="/">
                    {t('landing_enter')}
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </Button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Carte des plans — en grand, première priorité à l'écran */}
      {mapVisible && (
        <section
          className={cn(
            'mt-3 flex min-h-0 flex-1 flex-col transition-all duration-300 ease-out',
            phase === 'leaving' && 'pointer-events-none -translate-y-1 opacity-0',
          )}
          aria-label={t('landing_map_title')}
        >
          <div className="mb-2 flex-none">
            <h2 className="text-base font-bold sm:text-lg">{t('landing_map_title')}</h2>
            <p className="hidden text-sm text-fg-muted sm:block">{t('landing_map_sub')}</p>
          </div>
          <div className="min-h-0 flex-1">
            {/* Valider → la carte s'enlève et on est déjà sur l'accueil. */}
            <FranceMap onValidated={finishValidate} />
          </div>
        </section>
      )}
    </div>
  )
}
