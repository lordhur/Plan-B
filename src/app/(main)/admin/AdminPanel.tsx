'use client'

import { useMemo, useState } from 'react'

import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useLang } from '@/lib/i18n'
import { trpc } from '@/lib/trpc'
import { useCurrentUser } from '@/lib/session'
import { cn } from '@/lib/utils'
import {
  Ban,
  CalendarX,
  Eye,
  FileText,
  Flag,
  Pencil,
  RefreshCcw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react'

/**
 * DASHBOARD ADMINISTRATION (role = "admin") — vue d'ensemble, membres
 * (présence « vu il y a … », bannissement, suppression), modération des
 * signalements, gestion des plans et des fiches de présentation.
 * Toutes les actions sont aussi vérifiées côté serveur (adminProcedure).
 */

type Tab = 'overview' | 'users' | 'reports' | 'events' | 'fiches'

/** Présence : « En ligne » puis approx. minutes → heures → jours. */
function lastSeenLabel(
  d: Date | string | null | undefined,
  t: (k: string) => string,
): { online: boolean; label: string } {
  if (!d) return { online: false, label: t('admin_never_seen') }
  const diff = Date.now() - new Date(d).getTime()
  const min = Math.floor(diff / 60_000)
  if (min < 5) return { online: true, label: t('admin_online') }
  if (min < 60) return { online: false, label: t('admin_seen_min').replace('{n}', String(min)) }
  const h = Math.floor(min / 60)
  if (h < 24) return { online: false, label: t('admin_seen_hours').replace('{n}', String(h)) }
  return { online: false, label: t('admin_seen_days').replace('{n}', String(Math.floor(h / 24))) }
}

function nameOf(u: { displayName?: string | null; firstName?: string; lastName?: string }) {
  return u.displayName || [u.firstName, u.lastName].filter(Boolean).join(' ') || '—'
}

export function AdminPanel() {
  const { t } = useLang()
  const { isAuthenticated, isLoading, user } = useCurrentUser()
  const isAdmin = isAuthenticated && user?.role === 'admin'

  const [tab, setTab] = useState<Tab>('overview')
  const [userQuery, setUserQuery] = useState('')
  const [userFilter, setUserFilter] = useState<'all' | 'online' | 'banned'>('all')
  const [reportStatus, setReportStatus] = useState<'PENDING' | 'RESOLVED' | 'DISMISSED'>('PENDING')
  const [eventQuery, setEventQuery] = useState('')
  const [ficheQuery, setFicheQuery] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  const utils = trpc.useUtils()
  const stats = trpc.admin.stats.useQuery(undefined, { enabled: isAdmin })
  const users = trpc.admin.users.useQuery(
    { q: userQuery || undefined, filter: userFilter, limit: 60 },
    { enabled: isAdmin },
  )
  const reports = trpc.admin.reports.useQuery(
    { status: reportStatus, limit: 60 },
    { enabled: isAdmin },
  )
  const events = trpc.admin.events.useQuery(
    { q: eventQuery || undefined, limit: 60 },
    { enabled: isAdmin },
  )
  const fiches = trpc.admin.fiches.useQuery(
    { q: ficheQuery || undefined, limit: 60 },
    { enabled: isAdmin },
  )

  const invalidateAll = () => {
    void utils.admin.stats.invalidate()
    void utils.admin.users.invalidate()
    void utils.admin.reports.invalidate()
    void utils.admin.events.invalidate()
    void utils.admin.fiches.invalidate()
  }

  const makeAction =
    (key: string, run: () => Promise<unknown>, confirmMsg?: string) => async () => {
      if (confirmMsg && !window.confirm(confirmMsg)) return
      setBusy(key)
      try {
        await run()
        invalidateAll()
      } finally {
        setBusy(null)
      }
    }

  const banM = trpc.admin.banUser.useMutation()
  const unbanM = trpc.admin.unbanUser.useMutation()
  const delUserM = trpc.admin.deleteUser.useMutation()
  const delEventM = trpc.admin.deleteEvent.useMutation()
  const delFicheM = trpc.admin.deleteFiche.useMutation()
  const resolveM = trpc.admin.resolveReport.useMutation()

  const banUser = (id: string, name: string) =>
    makeAction(`ban-${id}`, () => banM.mutateAsync({ id }), t('admin_confirm_ban') + `\n(${name})`)
  const unbanUser = (id: string, name: string) =>
    makeAction(
      `unban-${id}`,
      () => unbanM.mutateAsync({ id }),
      t('admin_confirm_unban') + `\n(${name})`,
    )
  const deleteUser = (id: string, name: string) =>
    makeAction(
      `del-${id}`,
      () => delUserM.mutateAsync({ id }),
      t('admin_confirm_delete_user') + `\n(${name})`,
    )
  const deleteEvent = (id: string, name: string) =>
    makeAction(
      `evt-${id}`,
      () => delEventM.mutateAsync({ id }),
      t('admin_confirm_delete_event') + `\n(${name})`,
    )
  const deleteFiche = (id: string, name: string) =>
    makeAction(
      `fiche-${id}`,
      () => delFicheM.mutateAsync({ id }),
      t('admin_confirm_delete_fiche') + `\n(${name})`,
    )

  const tabs = useMemo(
    () =>
      [
        { id: 'overview' as Tab, label: t('admin_tab_overview'), icon: Eye },
        { id: 'users' as Tab, label: t('admin_tab_users'), icon: Users },
        { id: 'reports' as Tab, label: t('admin_tab_reports'), icon: Flag },
        { id: 'events' as Tab, label: t('admin_tab_events'), icon: Pencil },
        { id: 'fiches' as Tab, label: t('admin_tab_fiches'), icon: FileText },
      ].filter((x) => x),
    [t],
  )

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-fg-muted">
        <RefreshCcw className="mr-2 h-4 w-4 animate-spin" aria-hidden /> …
      </div>
    )
  }
  if (!isAdmin) {
    return (
      <div className="mx-auto mt-10 max-w-md rounded-2xl border border-border bg-card p-6 text-center">
        <ShieldCheck className="mx-auto h-8 w-8 text-fg-muted" aria-hidden />
        <p className="mt-3 font-bold">{t('admin_denied')}</p>
      </div>
    )
  }

  const s = stats.data

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-4 sm:px-6">
      <header className="flex items-center gap-2">
        <ShieldCheck className="h-6 w-6 text-primary-600" aria-hidden />
        <h1 className="text-xl font-extrabold tracking-tight">{t('admin_title')}</h1>
      </header>

      {/* Onglets */}
      <nav className="flex gap-1.5 overflow-x-auto pb-1">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-bold transition-colors',
              tab === id
                ? 'border-primary-600 bg-primary-600 text-white'
                : 'border-border bg-card text-fg-muted hover:text-fg',
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {label}
            {id === 'reports' && (s?.reports ?? 0) > 0 && (
              <span className="rounded-full bg-danger-500 px-1.5 text-[10px] font-black text-white">
                {s?.reports}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* VUE D'ENSEMBLE */}
      {tab === 'overview' && s && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(
            [
              ['users', t('admin_stat_users'), s.users, 'users'],
              ['online', t('admin_stat_online'), s.online, 'users'],
              ['banned', t('admin_stat_banned'), s.banned, 'users'],
              ['reports', t('admin_stat_reports'), s.reports, 'reports'],
              ['events', t('admin_stat_events'), s.events, 'events'],
              ['upcoming', t('admin_stat_upcoming'), s.upcoming, 'events'],
              ['fiches', t('admin_stat_fiches'), s.fiches, 'fiches'],
              ['unverified', t('admin_stat_unverified'), s.unverified, 'users'],
            ] as [string, string, number, Tab][]
          ).map(([key, label, value, target]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(target)}
              className="rounded-2xl border border-border bg-card p-3 text-left transition-colors hover:border-primary-500/50"
            >
              <p className="text-2xl font-black tabular-nums text-primary-600">{value}</p>
              <p className="mt-0.5 text-xs font-semibold text-fg-muted">{label}</p>
            </button>
          ))}
        </div>
      )}

      {/* UTILISATEURS */}
      {tab === 'users' && (
        <section className="space-y-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
              aria-hidden
            />
            <Input
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              placeholder={t('admin_search_ph')}
              className="pl-8"
              aria-label={t('admin_search_ph')}
            />
          </div>
          <div className="flex gap-1.5">
            {(
              [
                ['all', t('admin_filter_all')],
                ['online', t('admin_filter_online')],
                ['banned', t('admin_filter_banned')],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setUserFilter(id)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-bold transition-colors',
                  userFilter === id
                    ? 'border-primary-600 bg-primary-600 text-white'
                    : 'border-border bg-card text-fg-muted',
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <ul className="space-y-2">
            {(users.data ?? []).map((u) => {
              const presence = lastSeenLabel(u.lastSeenAt, t)
              const name = nameOf(u)
              return (
                <li
                  key={u.id}
                  className="rounded-2xl border border-border bg-card p-3 sm:flex sm:items-center sm:gap-3"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <div className="relative shrink-0">
                      <Avatar src={u.avatarUrl} name={name} size="md" />
                      {presence.online && (
                        <span
                          className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-card bg-success-500"
                          aria-label={t('admin_online')}
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-1 truncate text-sm font-bold">
                        {name}
                        {u.role === 'admin' && (
                          <span className="rounded-full bg-primary-600 px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
                            {t('admin_admin_badge')}
                          </span>
                        )}
                        {u.isBanned && (
                          <span className="rounded-full bg-danger-500 px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
                            {t('admin_banned_badge')}
                          </span>
                        )}
                        {!u.emailVerified && !u.isBanned && (
                          <span className="rounded-full bg-warning-500/15 px-1.5 py-0.5 text-[9px] font-black uppercase text-warning-600">
                            {t('admin_unverified_badge')}
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-fg-muted">{u.email}</p>
                      <p className="text-[11px] font-semibold">
                        <span className={presence.online ? 'text-success-600' : 'text-fg-muted'}>
                          {presence.label}
                        </span>
                        {u.city ? <span className="text-fg-muted"> · {u.city}</span> : null}
                        <span className="text-fg-muted">
                          {' '}
                          ·{' '}
                          {t('admin_plans_count').replace('{n}', String(u._count.organizedEvents))}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 flex gap-1.5 sm:mt-0">
                    {u.isBanned ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={u.role === 'admin' || busy === `unban-${u.id}`}
                        onClick={unbanUser(u.id, name)}
                      >
                        <RefreshCcw className="h-3.5 w-3.5" aria-hidden /> {t('admin_unban')}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={u.role === 'admin' || busy === `ban-${u.id}`}
                        onClick={banUser(u.id, name)}
                      >
                        <Ban className="h-3.5 w-3.5" aria-hidden /> {t('admin_ban')}
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={u.role === 'admin' || busy === `del-${u.id}`}
                      onClick={deleteUser(u.id, name)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden /> {t('admin_delete')}
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
          {users.data && users.data.length === 0 && (
            <p className="py-6 text-center text-sm text-fg-muted">{t('admin_no_data')}</p>
          )}
        </section>
      )}

      {/* MODÉRATION */}
      {tab === 'reports' && (
        <section className="space-y-2">
          <div className="flex gap-1.5">
            {(
              [
                ['PENDING', t('admin_reports_pending')],
                ['RESOLVED', t('admin_reports_resolved')],
                ['DISMISSED', t('admin_reports_dismissed')],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setReportStatus(id)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-bold transition-colors',
                  reportStatus === id
                    ? 'border-primary-600 bg-primary-600 text-white'
                    : 'border-border bg-card text-fg-muted',
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <ul className="space-y-2">
            {(reports.data?.reports ?? []).map((r) => {
              const reportedName = nameOf(r.reported)
              const evt = r.eventId ? reports.data?.eventsById[r.eventId] : undefined
              return (
                <li key={r.id} className="rounded-2xl border border-border bg-card p-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-danger-500/10 px-2 py-0.5 text-[10px] font-black uppercase text-danger-600">
                      {r.reason}
                    </span>
                    <span className="ml-auto text-[11px] text-fg-muted">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {r.description && <p className="mt-1.5 text-sm text-fg">{r.description}</p>}
                  <p className="mt-1.5 text-xs text-fg-muted">
                    {t('admin_report_by')}{' '}
                    <span className="font-bold text-fg">{nameOf(r.reporter)}</span>{' '}
                    {t('admin_report_about')}{' '}
                    <span className="font-bold text-fg">{reportedName}</span>
                    {r.reported.isBanned ? ` (${t('admin_banned_badge').toLowerCase()})` : ''}
                  </p>
                  {evt && (
                    <p className="mt-1 rounded-lg bg-bg-secondary/70 px-2 py-1 text-xs">
                      <span className="font-bold">{evt.title}</span>
                      <span className="text-fg-muted"> · {evt.city}</span>
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {reportStatus === 'PENDING' && (
                      <>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={r.reported.isBanned || busy === `ban-${r.reported.id}`}
                          onClick={banUser(r.reported.id, reportedName)}
                        >
                          <Ban className="h-3.5 w-3.5" aria-hidden /> {t('admin_ban_reported')}
                        </Button>
                        {evt && (
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={busy === `evt-${evt.id}`}
                            onClick={deleteEvent(evt.id, evt.title)}
                          >
                            <CalendarX className="h-3.5 w-3.5" aria-hidden />{' '}
                            {t('admin_delete_reported_event')}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          disabled={busy === `res-${r.id}`}
                          onClick={makeAction(`res-${r.id}`, () =>
                            resolveM.mutateAsync({ id: r.id, status: 'RESOLVED' }),
                          )}
                        >
                          {t('admin_resolve')}
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busy === `dis-${r.id}`}
                          onClick={makeAction(`dis-${r.id}`, () =>
                            resolveM.mutateAsync({ id: r.id, status: 'DISMISSED' }),
                          )}
                        >
                          {t('admin_dismiss')}
                        </Button>
                      </>
                    )}
                    {evt && reportStatus !== 'PENDING' && (
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={busy === `evt-${evt.id}`}
                        onClick={deleteEvent(evt.id, evt.title)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden /> {t('admin_delete')}
                      </Button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
          {reports.data && reports.data.reports.length === 0 && (
            <p className="py-6 text-center text-sm text-fg-muted">{t('admin_no_data')}</p>
          )}
        </section>
      )}

      {/* ÉVÉNEMENTS */}
      {tab === 'events' && (
        <section className="space-y-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
              aria-hidden
            />
            <Input
              value={eventQuery}
              onChange={(e) => setEventQuery(e.target.value)}
              placeholder={t('admin_search_event_ph')}
              className="pl-8"
              aria-label={t('admin_search_event_ph')}
            />
          </div>
          <ul className="space-y-2">
            {(events.data ?? []).map((e) => {
              const organizer = nameOf(e.organizer)
              return (
                <li
                  key={e.id}
                  className="rounded-2xl border border-border bg-card p-3 sm:flex sm:items-center sm:gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{e.title}</p>
                    <p className="text-xs text-fg-muted">
                      {e.city} · {new Date(e.startDate).toLocaleDateString()} ·{' '}
                      <span className="font-semibold">{organizer}</span> · {e.status}
                      {e.isFree ? '' : ` · ${e.price ?? 0} €`}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="destructive"
                    className="mt-2 sm:mt-0"
                    disabled={busy === `evt-${e.id}`}
                    onClick={deleteEvent(e.id, e.title)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden /> {t('admin_delete')}
                  </Button>
                </li>
              )
            })}
          </ul>
          {events.data && events.data.length === 0 && (
            <p className="py-6 text-center text-sm text-fg-muted">{t('admin_no_data')}</p>
          )}
        </section>
      )}

      {/* FICHES DE PRÉSENTATION */}
      {tab === 'fiches' && (
        <section className="space-y-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
              aria-hidden
            />
            <Input
              value={ficheQuery}
              onChange={(e) => setFicheQuery(e.target.value)}
              placeholder={t('admin_search_ph')}
              className="pl-8"
              aria-label={t('admin_search_ph')}
            />
          </div>
          <ul className="space-y-2">
            {(fiches.data ?? []).map((f) => {
              const owner = nameOf(f.user)
              return (
                <li
                  key={f.id}
                  className="rounded-2xl border border-border bg-card p-3 sm:flex sm:items-center sm:gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{f.title}</p>
                    <p className="line-clamp-2 text-xs text-fg-muted">{f.about}</p>
                    <p className="text-[11px] font-semibold text-fg-muted">
                      {owner}
                      {f.profession ? ` · ${f.profession}` : ''}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="destructive"
                    className="mt-2 sm:mt-0"
                    disabled={busy === `fiche-${f.id}`}
                    onClick={deleteFiche(f.id, f.title)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden /> {t('admin_delete')}
                  </Button>
                </li>
              )
            })}
          </ul>
          {fiches.data && fiches.data.length === 0 && (
            <p className="py-6 text-center text-sm text-fg-muted">{t('admin_no_data')}</p>
          )}
        </section>
      )}
    </div>
  )
}
