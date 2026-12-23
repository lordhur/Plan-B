import { getCurrentUser } from '@/server/auth'
import { FeedPage } from '@/components/home/FeedPage'
import { LandingPage } from '@/components/home/LandingPage'

/**
 * ACCUEIL — deux visages selon la session (cookie vérifié côté serveur,
 * sans flash) :
 * - visiteur non connecté → la vraie page d'accueil : présentation, choix
 *   du pays et carte des plans ;
 * - membre connecté → le fil d'actualité (la carte est sur /welcome,
 *   un bouton y renvoie depuis le fil).
 */
export default async function HomePage() {
  const user = await getCurrentUser()
  return user ? <FeedPage /> : <LandingPage />
}
