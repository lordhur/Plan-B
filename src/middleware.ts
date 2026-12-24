import { NextResponse, type NextRequest } from 'next/server'

/**
 * VERROU D'ACCÈS (phase de préparation) — spec :
 * le site n'est accessible que depuis les domaines Vercel autorisés,
 * avec la clé de l'APK (injectée à la compilation du WebView) ou avec
 * un lien débloquant (clé secrète, posée en cookie HttpOnly).
 * Tout le monde reçoit une page 403. À la publication : supprimer ce
 * fichier = déblocage complet en un point.
 */

const COOKIE = 'planb_gate'
const ALLOWED_HOSTS = new Set([
  'www.planbapp.net',
  'planbapp.net',
  'planb-lord-hur-tv.vercel.app', // NEXT_PUBLIC_APP_URL actuel (redirections OAuth)
  'lordhurplanb.vercel.app', // alias Vercel du projet
  'lordhurplanb-lord-hur-tv.vercel.app',
])

// Échecs de déblocage par IP (anti devinette de clé) — mémoire par isolate.
const fails = new Map<string, number[]>()
const FAIL_LIMIT = 12
const FAIL_WINDOW_MS = 10 * 60 * 1000

function denyPage(status: 403 | 429, message: string) {
  return new NextResponse(
    `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Plan B — accès en préparation</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#120a24;color:#fff;font-family:system-ui,-apple-system,sans-serif;text-align:center}main{padding:32px;max-width:440px}h1{font-size:21px;margin:0 0 12px}p{color:#c4b5fd;line-height:1.6;margin:0 0 8px}small{color:#8b5cf6}</style>
</head><body><main><h1>🔒 Plan B — accès en préparation</h1>
<p>${message}</p>
<small>Le site ouvrira ses portes très bientôt.</small></main></body></html>`,
    {
      status,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'x-robots-tag': 'noindex, nofollow',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'DENY',
      },
    },
  )
}

function ipOf(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
}

function tooManyFails(ip: string): boolean {
  const now = Date.now()
  const arr = (fails.get(ip) ?? []).filter((t) => now - t < FAIL_WINDOW_MS)
  if (arr.length >= FAIL_LIMIT) {
    fails.set(ip, arr)
    return true
  }
  arr.push(now)
  fails.set(ip, arr)
  return false
}

function setSecurityHeaders(res: NextResponse, req: NextRequest) {
  const path = req.nextUrl.pathname
  res.headers.set('x-content-type-options', 'nosniff')
  res.headers.set('x-frame-options', 'DENY')
  res.headers.set('referrer-policy', 'strict-origin-when-cross-origin')
  res.headers.set(
    'permissions-policy',
    'camera=(self), microphone=(self), geolocation=(self), payment=(), usb=()',
  )
  res.headers.set(
    'content-security-policy',
    "frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  )
  res.headers.set('strict-transport-security', 'max-age=31536000')
  // Pages non mises en cache par défaut (contenu privé) ; les assets
  // Next hachés restent cacheables.
  if (!path.startsWith('/_next/')) {
    res.headers.set('cache-control', 'no-store')
  }
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const host = (req.headers.get('host') ?? '').toLowerCase()

  // Dev local : pas de verrou.
  if (process.env.NODE_ENV !== 'production') return NextResponse.next()

  const secret = process.env.APP_GATE_SECRET ?? ''
  const apkSecret = process.env.APP_GATE_APK ?? ''
  const k = req.nextUrl.searchParams.get('k') ?? ''
  const cookie = req.cookies.get(COOKIE)?.value ?? ''
  const unlocked =
    (secret.length > 0 && (k === secret || cookie === secret)) ||
    (apkSecret.length > 0 && (k === apkSecret || cookie === apkSecret))

  // Déblocage : ?k=… pose le cookie HttpOnly (liens testeurs, agent,
  // APK) puis laisse la navigation se faire librement.
  if (unlocked) {
    const res = NextResponse.next()
    if (k) {
      res.cookies.set(COOKIE, k, {
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 180,
      })
    }
    setSecurityHeaders(res, req)
    return res
  }

  // Exemptions : robots (les moteurs voient « tout interdit »), les
  // retours OAuth (Google/Facebook redirigent sans secret) et les crons
  // Vercel (Authorization: Bearer CRON_SECRET).
  const cronSecret = process.env.CRONSECRET ?? process.env.CRON_SECRET ?? ''
  const isCron =
    cronSecret.length > 0 && req.headers.get('authorization') === `Bearer ${cronSecret}`
  if (isCron || pathname === '/robots.txt' || pathname.startsWith('/api/oauth/')) {
    const res = NextResponse.next()
    if (secret.length > 0) {
      res.cookies.set(COOKIE, secret, {
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 180,
      })
    }
    return res
  }

  // Hôte inconnu (header Host falsifié / domaine parasite).
  if (!ALLOWED_HOSTS.has(host)) {
    return denyPage(403, 'Ce domaine n’est pas autorisé.')
  }

  // Clé absente ou fausse → compteur (anti devinette) puis 403.
  if (tooManyFails(ipOf(req))) {
    return denyPage(429, 'Trop de tentatives. Réessayez dans quelques minutes.')
  }

  return denyPage(403, 'Le site est réservé pendant sa phase de préparation.')
}

export const config = {
  // Tout sauf les assets Next déjà hachés (perf) — le reste est verrouillé.
  matcher: ['/((?!_next/static|_next/image).*)'],
}
