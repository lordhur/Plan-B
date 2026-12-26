/**
 * PRÉSENCE — libellé « en ligne / vu il y a … » partagé (profils).
 * Fenêtre « en ligne » : vu il y a moins de 5 minutes (ping toutes les 90 s).
 * Approximation demandée : minutes → heures → jours.
 */

const ONLINE_WINDOW_MS = 5 * 60 * 1000

export function presenceLabel(
  lastSeenAt: Date | string | null | undefined,
  t: (k: string) => string,
): { online: boolean; label: string } | null {
  if (!lastSeenAt) return null
  const min = Math.floor((Date.now() - new Date(lastSeenAt).getTime()) / 60_000)
  if (min < 5) return { online: true, label: t('presence_online') }
  if (min < 60) return { online: false, label: t('presence_seen_min').replace('{n}', String(min)) }
  const h = Math.floor(min / 60)
  if (h < 24) return { online: false, label: t('presence_seen_hours').replace('{n}', String(h)) }
  return {
    online: false,
    label: t('presence_seen_days').replace('{n}', String(Math.floor(h / 24))),
  }
}
