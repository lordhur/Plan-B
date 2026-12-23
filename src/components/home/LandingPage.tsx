'use client'

import { ArrowRight, LogIn, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useCurrentUser } from '@/lib/session'
import { useLang } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { FranceMap } from '@/components/map/FranceMap'

/**
 * VRAIE PAGE D'ACCUEIL (visiteurs non connectés) — présentation et la carte
 * des plans (région → département → ville), déplacée depuis le fil
 * d'actualité. Les membres y accèdent aussi via /welcome (bouton du fil).
 * En français, traduisible en anglais via le bouton du site — la
 * multi-country viendra plus tard (le site est fr/en aujourd'hui).
 */
export function LandingPage() {
  const { t } = useLang()
  const { isAuthenticated, isLoading } = useCurrentUser()

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Présentation */}
      <section className="rounded-3xl border border-border bg-card/70 p-6 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary-600">Plan B</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-4xl">
          {t('landing_baseline')}
        </h1>
        <p className="mt-3 max-w-2xl text-fg-muted">{t('landing_sub')}</p>

        {!isLoading && !isAuthenticated && (
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/register">
                <Sparkles className="h-4 w-4" aria-hidden />
                {t('feed_create_account')}
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/login">
                <LogIn className="h-4 w-4" aria-hidden />
                {t('auth_login_title')}
              </Link>
            </Button>
          </div>
        )}
        {!isLoading && isAuthenticated && (
          <div className="mt-6">
            <Button asChild>
              <Link href="/">
                {t('landing_enter')}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
          </div>
        )}
      </section>

      {/* Carte des plans — carte de France (région → département → ville) */}
      <section className="space-y-4" aria-label={t('landing_map_title')}>
        <div>
          <h2 className="text-lg font-bold sm:text-xl">{t('landing_map_title')}</h2>
          <p className="mt-1 text-sm text-fg-muted">{t('landing_map_sub')}</p>
        </div>
        <FranceMap />
      </section>
    </div>
  )
}
