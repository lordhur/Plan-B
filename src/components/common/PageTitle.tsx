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
  actions,
}: {
  icon: LucideIcon
  title: string
  subtitle?: string
  /** Actions optionnelles affichées À DROITE du titre (ex. Messages). */
  actions?: React.ReactNode
}) {
  return (
    <header className="mb-3 flex items-start justify-between gap-2">
      <div className="min-w-0">
        <h1 className="flex items-center gap-1.5 text-xl font-extrabold tracking-tight">
          <Icon className="h-5 w-5 shrink-0 text-primary-600" aria-hidden /> {title}
        </h1>
        {subtitle ? <p className="mt-0.5 text-xs text-fg-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-0.5 pt-0.5">{actions}</div> : null}
    </header>
  )
}
