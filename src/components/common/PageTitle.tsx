'use client'

import type { LucideIcon } from 'lucide-react'

/**
 * En-tête des onglets principaux — MÊME hauteur et MÊME style partout
 * (spec client) : icône violette + titre + sous-titre, alignés à la même
 * hauteur sur Accueil, Communauté, Activité, Messages et Profil.
 */
export function PageTitle({
  icon: Icon,
  title,
  subtitle,
}: {
  icon: LucideIcon
  title: string
  subtitle?: string
}) {
  return (
    <header className="mb-3">
      <h1 className="flex items-center gap-1.5 text-xl font-extrabold tracking-tight">
        <Icon className="h-5 w-5 shrink-0 text-primary-600" aria-hidden /> {title}
      </h1>
      {subtitle ? <p className="mt-0.5 text-xs text-fg-muted">{subtitle}</p> : null}
    </header>
  )
}
