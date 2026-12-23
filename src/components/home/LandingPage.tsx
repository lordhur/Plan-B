'use client'

import { ArrowRight, Globe, LogIn, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useCurrentUser } from '@/lib/session'
import { useLang } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { FranceMap } from '@/components/map/FranceMap'

/**
 * VRAIE PAGE D'ACCUEIL (visiteurs non connectés) — présentation, choix du
 * pays et la carte des plans (région → département → ville), déplacée depuis
 * le fil d'actualité. Les membres y accèdent aussi via /welcome (bouton du
 * fil). En français, traduisible en anglais via le sélecteur du site.
 */

/** Pays proposés — la carte ne couvre que la France aujourd'hui. */
const COUNTRIES = [
  { code: 'FR', fr: 'France', en: 'France' },
  { code: 'GB', fr: 'Angleterre', en: 'England' },
  { code: 'BE', fr: 'Belgique', en: 'Belgium' },
  { code: 'CH', fr: 'Suisse', en: 'Switzerland' },
  { code: 'ES', fr: 'Espagne', en: 'Spain' },
  { code: 'PT', fr: 'Portugal', en: 'Portugal' },
  { code: 'IT', fr: 'Italie', en: 'Italy' },
  { code: 'DE', fr: 'Allemagne', en: 'Germany' },
  { code: 'MA', fr: 'Maroc', en: 'Morocco' },
  { code: 'CA', fr: 'Canada', en: 'Canada' },
  { code: 'SN', fr: 'Sénégal', en: 'Senegal' },
] as const

const COUNTRY_STORAGE_KEY = 'planb_landing_country'

export function LandingPage() {
  const { t, lang } = useLang()
  const { isAuthenticated, isLoading } = useCurrentUser()
  const [country, setCountry] = useState<string>('FR')

  // Pays mémorisé (relecture après montage — évite tout décalage d'hydratation)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(COUNTRY_STORAGE_KEY)
      if (saved && COUNTRIES.some((c) => c.code === saved)) setCountry(saved)
    } catch {
      /* stockage indisponible : la France reste sélectionnée */
    }
  }, [])

  const selected = COUNTRIES.find((c) => c.code === country) ?? COUNTRIES[0]!
  const isFrance = selected.code === 'FR'
  const countryName = lang === 'en' ? selected.en : selected.fr

  const changeCountry = (code: string) => {
    setCountry(code)
    try {
      localStorage.setItem(COUNTRY_STORAGE_KEY, code)
    } catch {
      /* rien à mémoriser */
    }
  }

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

      {/* Carte des plans + choix du pays */}
      <section className="space-y-4" aria-label={t('landing_map_title')}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-bold sm:text-xl">{t('landing_map_title')}</h2>
            <p className="mt-1 text-sm text-fg-muted">{t('landing_map_sub')}</p>
          </div>
          <div className="sm:w-56">
            <Label htmlFor="landing-country" className="mb-1.5 flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5" aria-hidden />
              {t('landing_country_label')}
            </Label>
            <Select
              id="landing-country"
              value={country}
              onChange={(e) => changeCountry(e.target.value)}
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {lang === 'en' ? c.en : c.fr}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {/* Pays hors France : on explique que la carte couvre la France */}
        {!isFrance && (
          <div
            role="status"
            className="rounded-xl border border-warning-500/40 bg-warning-50 px-4 py-3 text-sm dark:bg-warning-500/10"
          >
            <p className="font-semibold text-warning-700 dark:text-warning-400">
              {t('landing_france_note')}
            </p>
            <p className="mt-0.5 text-fg-muted">
              {t('landing_other_country').replace('{pays}', countryName)}
            </p>
          </div>
        )}

        <FranceMap />
      </section>
    </div>
  )
}
