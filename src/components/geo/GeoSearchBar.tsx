'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { useLang } from '@/lib/i18n'
import { FRENCH_CITIES } from '@/lib/frenchCities'
import { FRENCH_DEPTS, FRENCH_REGIONS, type FrenchZone } from '@/lib/franceZones'
import { MAX_RADIUS_KM, MIN_RADIUS_KM, useLocationFilter } from '@/lib/locationFilter'
import { cn } from '@/lib/utils'

type Suggestion =
  | { kind: 'region'; label: string; kindLabel: string; zone: FrenchZone }
  | { kind: 'dept'; label: string; kindLabel: string; zone: FrenchZone }
  | { kind: 'city'; label: string; kindLabel: string; name: string; lat: number; lon: number }

/** Comparaison insensible aux accents et à la casse. */
function norm(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/**
 * Recherche de lieu (ville / département / région) + jauge de rayon en km,
 * DIRECTEMENT dans le fil d'actualité : on pose le filtre géographique sans
 * retourner sur la carte. La jauge est le même store que la carte (spec) —
 * les deux bougent ensemble.
 */
export function GeoSearchBar({ className }: { className?: string }) {
  const { t } = useLang()
  const { radiusKm, setFilter, setRadiusKm } = useLocationFilter()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const wrapRef = useRef<HTMLDivElement>(null)

  const suggestions = useMemo<Suggestion[]>(() => {
    const n = norm(q.trim())
    if (n.length < 2) return []
    const out: Suggestion[] = []
    for (const r of FRENCH_REGIONS) {
      if (norm(r.name).includes(n)) {
        out.push({ kind: 'region', label: r.name, kindLabel: t('feed_search_region'), zone: r })
      }
    }
    for (const d of FRENCH_DEPTS) {
      if (norm(d.name).includes(n) || norm(d.code) === n || norm(d.code).startsWith(n)) {
        out.push({
          kind: 'dept',
          label: d.name,
          kindLabel: `${t('feed_search_dept')} · ${d.code}`,
          zone: d,
        })
      }
    }
    for (const c of FRENCH_CITIES) {
      if (norm(c.name).includes(n)) {
        out.push({
          kind: 'city',
          label: c.name,
          kindLabel: `${t('feed_search_city')} · ${c.dept}`,
          name: c.name,
          lat: c.lat,
          lon: c.lon,
        })
      }
    }
    return out.slice(0, 10)
  }, [q, t])

  // Fermeture au clic extérieur.
  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  function choose(s: Suggestion) {
    if (s.kind === 'city') {
      setFilter({ type: 'city', name: s.name, lat: s.lat, lon: s.lon })
    } else {
      setFilter({ type: s.kind, name: s.zone.name, bbox: s.zone.bbox })
    }
    setQ('')
    setOpen(false)
    setActive(0)
  }

  return (
    <div ref={wrapRef} className={cn('flex flex-wrap items-center gap-2', className)}>
      {/* Champ de recherche + propositions automatiques */}
      <div className="relative min-w-[200px] flex-1">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
          aria-hidden
        />
        <input
          type="text"
          role="combobox"
          aria-expanded={open && suggestions.length > 0}
          aria-controls="geo-search-list"
          aria-autocomplete="list"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
            setActive(0)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setOpen(true)
              setActive((i) => Math.min(i + 1, suggestions.length - 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((i) => Math.max(i - 1, 0))
            } else if (e.key === 'Enter') {
              if (open && suggestions[active]) {
                e.preventDefault()
                choose(suggestions[active])
              }
            } else if (e.key === 'Escape') {
              setOpen(false)
            }
          }}
          placeholder={t('feed_search_placeholder')}
          className="w-full rounded-lg border border-border bg-bg-secondary/70 py-2 pl-8 pr-3 text-sm text-fg placeholder:text-fg-muted focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/25"
          aria-label={t('feed_search_placeholder')}
        />
        {open && suggestions.length > 0 && (
          <ul
            id="geo-search-list"
            role="listbox"
            className="absolute left-0 right-0 top-full z-[1200] mt-1 max-h-64 overflow-y-auto rounded-lg border border-border bg-card shadow-xl"
          >
            {suggestions.map((s, i) => (
              <li
                key={`${s.kind}-${s.label}-${s.kindLabel}`}
                role="option"
                aria-selected={i === active}
              >
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(s)}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 px-3 py-2 text-left',
                    i === active ? 'bg-primary-50 dark:bg-primary-950/40' : 'hover:bg-bg-secondary',
                  )}
                >
                  <span className="min-w-0 truncate text-sm font-semibold text-fg">{s.label}</span>
                  <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-fg-muted">
                    {s.kindLabel}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Jauge de rayon — même store (et même jauge) que la carte */}
      <div className="flex shrink-0 items-center gap-2 rounded-lg border border-border bg-bg-secondary/70 px-2.5 py-1.5">
        <span className="whitespace-nowrap text-[11px] font-black tabular-nums text-primary-600">
          {radiusKm} km
        </span>
        <input
          type="range"
          min={MIN_RADIUS_KM}
          max={MAX_RADIUS_KM}
          step={1}
          value={radiusKm}
          onChange={(e) => setRadiusKm(Number(e.target.value))}
          className="radius-range w-24 cursor-pointer sm:w-36"
          aria-label={t('map_radius')}
          aria-valuetext={`${radiusKm} ${t('map_radius_unit')}`}
        />
      </div>
    </div>
  )
}
