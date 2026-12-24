import { NextResponse } from 'next/server'

/**
 * Identifiant unique du déploiement en cours.
 * L'application mobile (APK / PWA) le compare à chaque chargement et à chaque
 * retour au premier plan : si l'identifiant a changé, la page se recharge une
 * fois pour servir la dernière version — sans réinstaller l'application.
 */
export const dynamic = 'force-dynamic'

export async function GET() {
  const id = process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.VERCEL_DEPLOYMENT_ID ?? 'local'
  return NextResponse.json({ id }, { headers: { 'cache-control': 'no-store, max-age=0' } })
}
