'use client'

import { ArrowRight, LogIn, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCurrentUser } from '@/lib/session'
import { useLang } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { FranceMap } from '@/components/map/FranceMap'

/**
 * VRAIE PAGE D'ACCUEIL (visiteurs non connectés) — présentation et la carte
 * des plans (région → département → ville), déplacée depuis le fil
 * d'actualité. Les membres y accèdent aussi via /welcome (bouton du fil).
 * Vue unique sans défilement : carte en priorité (APK) — « Valider » renvoie
 * sur l'accueil normal.
 */
export function LandingPage() {
  const { t } = useLang()
  const { isAuthenticated, isLoading } = useCurrentUser()
  const router = useRouter()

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
      <section className="mt-3 flex min-h-0 flex-1 flex-col" aria-label={t('landing_map_title')}>
        <div className="mb-2 flex-none">
          <h2 className="text-base font-bold sm:text-lg">{t('landing_map_title')}</h2>
          <p className="hidden text-sm text-fg-muted sm:block">{t('landing_map_sub')}</p>
        </div>
        <div className="min-h-0 flex-1">
          {/* Valider → retour sur la page d'accueil normale. */}
          <FranceMap onValidated={() => router.push('/')} />
        </div>
      </section>
    </div>
  )
}
