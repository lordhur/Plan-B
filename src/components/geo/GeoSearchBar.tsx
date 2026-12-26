'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Check, Search, X } from 'lucide-react'
import { useLang } from '@/lib/i18n'
import { FRENCH_CITIES } from '@/lib/frenchCities'
import { FRENCH_DEPTS, FRENCH_REGIONS, type FrenchZone } from '@/lib/franceZones'
import { MAX_RADIUS_KM, MIN_RADIUS_KM, useLocationFilter } from '@/lib/locationFilter'
import { cn } from '@/lib/utils'

type Suggestion =
  | { kind: 'region'; label: string; kindLabel: string; zone: FrenchZone }
  | { kind: 'dept'; label: string; kindLabel: string; zone: FrenchZone }
  | { kind: 'city'; label: string; kindLabel: string; name: string; lat: number; lon: number }

interface DeptPick {
  code: string
  name: string
}

interface CityPick {
  name: string
  lat: number
  lon: number
}

/** Commune renvoyée par l'API officielle geo.api.gouv.fr. */
interface GeoCommune {
  nom?: string
  centre?: { coordinates?: [number, number] }
  population?: number
}

/** Comparaison insensible aux accents et à la casse. */
function norm(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/**
 * Clé LOOSE (spec client) : accents, casse, TIRETS, apostrophes et ponctuation
 * ne gênent plus la recherche — « Saint-Tropez », « saint tropez » et
 * « sainttropez » mènent tous à la même ville.
 */
function loose(s: string): string {
  return norm(s)
    .replace(/[-'.`’]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Version compacte (sans espaces) pour comparer quelle que soit la syntaxe. */
function tight(s: string): string {
  return loose(s).replace(/ /g, '')
}

/** Sous-séquence : les lettres de la requête apparaissent dans l'ordre. */
function subseq(q: string, s: string): boolean {
  let i = 0
  for (let j = 0; j < s.length && i < q.length; j++) {
    if (s[j] === q[i]) i += 1
  }
  return i === q.length
}

/** Distance d'édition bornée : tolère les petites fautes d'orthographe. */
function withinEdit(a: string, b: string, max: number): boolean {
  if (a === b) return true
  if (Math.abs(a.length - b.length) > max) return false
  const prev: number[] = new Array(b.length + 1)
  const cur: number[] = new Array(b.length + 1)
  for (let j = 0; j <= b.length; j++) prev[j] = j
  for (let i = 1; i <= a.length; i++) {
    cur[0] = i
    let best = cur[0]!
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + cost)
      if (cur[j]! < best) best = cur[j]!
    }
    if (best > max) return false
    for (let j = 0; j <= b.length; j++) prev[j] = cur[j]!
  }
  return prev[b.length]! <= max
}

/**
 * Recherche de lieu (ville / département / région) + jauge de rayon en km,
 * DIRECTEMENT dans le fil d'actualité. Entonnoir demandé par le client :
 * région puis département puis ville — la jauge km et « Valider »
 * n'apparaissent qu'après le choix du département, et le rayon autour d'une
 * ville compte aussi les villes hors département (recherche par distance).
 * Toutes les communes de France sont proposées via l'API officielle
 * geo.api.gouv.fr (repli : la liste locale hors ligne).
 */
export function GeoSearchBar({
  className,
  leading,
}: {
  className?: string
  /** Emplacement affiché à gauche de la jauge km (ex. « Voir la carte »). */
  leading?: ReactNode
}) {
  const { t } = useLang()
  const { filter, radiusKm, setFilter, setRadiusKm } = useLocationFilter()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [deptPick, setDeptPick] = useState<DeptPick | null>(null)
  const [cityPick, setCityPick] = useState<CityPick | null>(null)
  const [remote, setRemote] = useState<GeoCommune[]>([])
  const [flash, setFlash] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  // L'entonnoir suit le filtre partagé (la carte peut aussi le modifier) :
  // rien ne « disparaît » — chaque choix reste affiché sous forme de puce.
  useEffect(() => {
    if (filter && filter.type === 'city') {
      // Ville validée (ici ou sur la carte) : le département choisi reste
      // affiché — on ajoute seulement la puce ville.
      setCityPick({ name: filter.name, lat: filter.lat, lon: filter.lon })
      return
    }
    if (!filter || filter.type === 'region') {
      setDeptPick(null)
      setCityPick(null)
      return
    }
    // Département : la sélection reste visible (puce + jauge + Valider).
    setCityPick(null)
    const code = FRENCH_DEPTS.find((d) => d.name === filter.name)?.code ?? ''
    setDeptPick({ code, name: filter.name })
  }, [filter])

  // Communes de France (débattage 250 ms, annulable) — toutes les villes,
  // même celles qui ne sont pas dans la liste locale.
  useEffect(() => {
    const n = q.trim()
    if (n.length < 2) {
      setRemote([])
      return
    }
    const ctrl = new AbortController()
    const timer = window.setTimeout(() => {
      const dept = deptPick?.code ? `&codeDepartement=${encodeURIComponent(deptPick.code)}` : ''
      const url = `https://geo.api.gouv.fr/communes?nom=${encodeURIComponent(n)}&fields=nom,centre,population&format=json${dept}`
      fetch(url, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : []))
        .then((data: unknown) => setRemote(Array.isArray(data) ? (data as GeoCommune[]) : []))
        .catch(() => undefined /* requête annulée ou hors ligne : repli local */)
    }, 250)
    return () => {
      ctrl.abort()
      window.clearTimeout(timer)
    }
  }, [q, deptPick])

  const suggestions = useMemo<Suggestion[]>(() => {
    const n = loose(q.trim())
    if (n.length < 2) return []
    const nt = tight(q.trim())
    // Correspondance exacte — quelle que soit la syntaxe (tirets, espaces,
    // apostrophes, accents).
    const exact = (s: string) => loose(s).includes(n) || tight(s).includes(nt)
    const out: Suggestion[] = []
    for (const r of FRENCH_REGIONS) {
      if (exact(r.name)) {
        out.push({ kind: 'region', label: r.name, kindLabel: t('feed_search_region'), zone: r })
      }
    }
    for (const d of FRENCH_DEPTS) {
      if (exact(d.name) || norm(d.code) === n || norm(d.code).startsWith(n)) {
        out.push({
          kind: 'dept',
          label: d.name,
          kindLabel: `${t('feed_search_dept')} · ${d.code}`,
          zone: d,
        })
      }
    }
    // Villes : API officielle (toutes les communes) + liste locale (hors ligne).
    const seen = new Set<string>()
    const cities: { name: string; lat: number; lon: number; pop: number }[] = []
    for (const c of remote) {
      const nom = c.nom ?? ''
      const lon = c.centre?.coordinates?.[0]
      const lat = c.centre?.coordinates?.[1]
      if (!nom || typeof lat !== 'number' || typeof lon !== 'number') continue
      const key = tight(nom)
      if (seen.has(key)) continue
      seen.add(key)
      cities.push({ name: nom, lat, lon, pop: c.population ?? 0 })
    }
    for (const c of FRENCH_CITIES) {
      const key = tight(c.name)
      if (seen.has(key)) continue
      seen.add(key)
      cities.push({ name: c.name, lat: c.lat, lon: c.lon, pop: c.pop })
    }
    // Aide à l'orthographe (spec client) : 1) syntaxe libre, 2) lettres dans
    // l'ordre (« ment » → Menton), 3) petites fautes tolérées (« manton »).
    let picked = cities.filter((c) => exact(c.name))
    if (picked.length === 0) {
      picked = cities.filter((c) => subseq(nt, tight(c.name)))
    }
    if (picked.length === 0) {
      const tol = nt.length >= 7 ? 2 : 1
      picked = cities.filter((c) => {
        const full = tight(c.name)
        return (
          withinEdit(nt, full, tol) ||
          c.name.split(/[\s-]/).some((w) => w.length >= 4 && withinEdit(nt, tight(w), tol))
        )
      })
    }
    // Les villes les plus peuplées d'abord.
    picked.sort((a, b) => b.pop - a.pop)
    for (const c of picked) {
      if (out.length >= 10) break
      out.push({
        kind: 'city',
        label: c.name,
        kindLabel: t('feed_search_city'),
        name: c.name,
        lat: c.lat,
        lon: c.lon,
      })
    }
    return out.slice(0, 10)
  }, [q, t, remote])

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
      if (deptPick) {
        // Ville du département choisi : le filtre reste le département
        // jusqu'au « Valider » — alors le rayon traverse les frontières
        // (les villes hors département dans le rayon comptent aussi).
        setCityPick({ name: s.name, lat: s.lat, lon: s.lon })
      } else {
        setFilter({ type: 'city', name: s.name, lat: s.lat, lon: s.lon })
      }
    } else if (s.kind === 'dept') {
      // Étape 1 : le département est CHOISI mais pas encore validé —
      // « Valider » confirme tout le département (sans jauge pour l'instant).
      setDeptPick({ code: s.zone.code, name: s.zone.name })
    } else {
      setFilter({ type: s.kind, name: s.zone.name, bbox: s.zone.bbox })
    }
    setQ('')
    setOpen(false)
    setActive(0)
    setRemote([])
  }

  function applyValidation() {
    if (cityPick) {
      // Le rayon autour de la ville compte les villes hors département
      // (recherche par distance, spec client). Le « Validé ! » n'apparaît
      // que pour la ville (spec client).
      setFilter({ type: 'city', name: cityPick.name, lat: cityPick.lat, lon: cityPick.lon })
      setFlash(true)
      window.setTimeout(() => setFlash(false), 900)
    } else if (deptPick) {
      // Étape 2 : validation du département entier — sans jauge ni fanion.
      const d = FRENCH_DEPTS.find((x) => x.code === deptPick.code)
      if (d) setFilter({ type: 'dept', name: d.name, bbox: d.bbox })
    }
  }

  // Le département choisi est-il VALIDÉ (le filtre partagé le reflète) ?
  const deptValidated = filter?.type === 'dept' && deptPick?.name === filter.name
  // Jauge km : uniquement APRÈS validation du département, ou quand une
  // ville est choisie pour son km spécifique (spec client).
  const showGauge = deptValidated || !!cityPick

  const showChip = filter?.type === 'region' || !!deptPick || !!cityPick

  return (
    <div ref={wrapRef} className={cn('flex flex-wrap items-center gap-2', className)}>
      {/* Rangée 1 : l'emplacement fourni (« Voir la carte »), seul sur sa
          ligne — la jauge km vit maintenant DANS la bulle des puces, à
          droite du département ou de la ville sélectionné (spec client). */}
      {leading && <div className="flex w-full items-center gap-2">{leading}</div>}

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
            className="geo-pop absolute left-0 right-0 top-full z-[1200] mt-1 max-h-64 overflow-y-auto rounded-lg border border-border bg-card shadow-xl"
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

      {/* Bulle sous la barre de recherche : les puces du choix en cours
          (région / département / ville) + la jauge km À DROITE du département
          ou de la ville sélectionné (spec client) + « Valider » à droite. */}
      {(showChip || showGauge) && (
        <div className="geo-pop flex w-full flex-wrap items-center gap-1.5">
          {showChip && (
            <>
              {filter?.type === 'region' && (
                <button
                  type="button"
                  onClick={() => setFilter(null)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-primary-500/40 bg-primary-50 px-2.5 py-1 text-xs font-bold text-primary-700 transition-colors hover:bg-primary-100 dark:bg-primary-500/10 dark:text-primary-300 dark:hover:bg-primary-500/20"
                  aria-label={`${t('feed_search_region')} : ${filter.name} — retirer`}
                >
                  <span className="max-w-[180px] truncate">{filter.name}</span>
                  <span className="text-[9px] font-black uppercase tracking-wide opacity-60">
                    {t('feed_search_region')}
                  </span>
                  <X className="h-3 w-3 opacity-70" aria-hidden />
                </button>
              )}
              {deptPick && (
                <button
                  type="button"
                  onClick={() => {
                    setDeptPick(null)
                    setCityPick(null)
                    setFilter(null)
                  }}
                  className="geo-pop inline-flex items-center gap-1.5 rounded-full border border-primary-500/40 bg-primary-50 px-2.5 py-1 text-xs font-bold text-primary-700 transition-colors hover:bg-primary-100 dark:bg-primary-500/10 dark:text-primary-300 dark:hover:bg-primary-500/20"
                  aria-label={`${t('feed_search_dept')} : ${deptPick.name} — retirer`}
                >
                  <span className="max-w-[180px] truncate">{deptPick.name}</span>
                  <span className="text-[9px] font-black uppercase tracking-wide opacity-60">
                    {t('feed_search_dept')}
                  </span>
                  <X className="h-3 w-3 opacity-70" aria-hidden />
                </button>
              )}
              {cityPick && (
                <button
                  type="button"
                  onClick={() => {
                    // On revient au département choisi (ou à rien) : la puce
                    // ville disparaît, la jauge suit l'état validé.
                    setCityPick(null)
                    if (deptPick) {
                      const d = FRENCH_DEPTS.find((x) => x.code === deptPick.code)
                      if (d && filter?.type === 'city')
                        setFilter({ type: 'dept', name: d.name, bbox: d.bbox })
                    } else if (filter?.type === 'city') {
                      setFilter(null)
                    }
                  }}
                  className="geo-pop inline-flex items-center gap-1.5 rounded-full border border-primary-600 bg-primary-600 px-2.5 py-1 text-xs font-bold text-white transition-colors hover:bg-primary-700"
                  aria-label={`${t('feed_search_city')} : ${cityPick.name} — retirer`}
                >
                  <span className="max-w-[180px] truncate">{cityPick.name}</span>
                  <span className="text-[9px] font-black uppercase tracking-wide opacity-80">
                    {t('feed_search_city')}
                  </span>
                  <X className="h-3 w-3 opacity-90" aria-hidden />
                </button>
              )}
            </>
          )}
          {/* Jauge km DANS la bulle (spec client) : à droite du département
              ou de la ville sélectionné. N'apparaît qu'après la validation
              du département (ou quand une ville est choisie pour son km). */}
          {showGauge && (
            <div className="geo-pop flex min-w-[130px] flex-1 items-center gap-2 rounded-lg border border-border bg-bg-secondary/70 px-2.5 py-1.5">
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
                className="radius-range min-w-0 flex-1 cursor-pointer"
                aria-label={t('map_radius')}
                aria-valuetext={`${radiusKm} ${t('map_radius_unit')}`}
              />
              <span className="hidden min-w-0 shrink truncate text-[10px] leading-snug text-fg-muted sm:inline">
                {cityPick ? t('map_radius_hint') : t('map_radius_zone_hint')}
              </span>
            </div>
          )}
          {/* « Valider » à droite des puces (emplacement demandé, spec
              client) : il confirme le département entier d'abord, puis la
              ville choisie — le fanion « Validé ! » reste réservé à la
              ville. */}
          {deptPick && (!deptValidated || cityPick) && (
            <button
              type="button"
              onClick={applyValidation}
              className={cn(
                'geo-pop ml-auto inline-flex shrink-0 items-center gap-1.5 self-stretch rounded-lg px-5 py-2.5 text-sm font-bold text-white shadow-lg transition-colors transition-transform duration-150',
                flash ? 'scale-105 bg-success-600' : 'bg-primary-600 hover:bg-primary-700',
              )}
            >
              <Check className="h-4 w-4" strokeWidth={3} aria-hidden />
              {flash ? t('map_validated_btn') : t('map_validate')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
