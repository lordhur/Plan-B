import { getCurrentUser } from '@/server/auth'
import { FeedPage } from '@/components/home/FeedPage'
import { LandingPage } from '@/components/home/LandingPage'

/**
 * ACCUEIL — deux visages selon la session (cookie vérifié côté serveur,
 * sans flash) :
 * - visiteur non connecté → la page d'accueil : présentation + carte des
 *   plans la première fois ; une fois la zone validée, le visiteur est
 *   basculé côté client sur le FIL (plans et fiches de sa zone, en lecture
 *   libre — inscription requise pour agir) ;
 * - membre connecté → le fil d'actualité (la carte est sur /welcome,
 *   un bouton y renvoie depuis le fil).
 */
export default async function HomePage() {
  const user = await getCurrentUser()
  return user ? <FeedPage /> : <LandingPage />
}
