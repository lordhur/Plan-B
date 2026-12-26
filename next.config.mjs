import withPWAInit from '@ducanh2912/next-pwa'

const withPWA = withPWAInit({
  dest: 'public',
  // Le Service Worker n'est actif qu'en production (évite le cache en dev)
  disable: process.env.NODE_ENV === 'development',
  register: true,
  // NE PLUS garder les pages en cache entre les navigations (spec client :
  // chaque déploiement doit être visible immédiatement, sans rechargement
  // forcé). Les librairies statiques (JS/CSS/images, hachées) restent
  // précachées par Workbox — elles changent de nom à chaque build.
  cacheOnFrontEndNav: false,
  aggressiveFrontEndNavCaching: false,
  // (spec client) ne JAMAIS recharger la page quand le réseau revient —
  // les coupures mobiles fréquentes provoquaient des actualisations surprises.
  reloadOnOnline: false,
  fallbacks: {
    document: '/offline',
  },
  workboxOptions: {
    // Mise à jour sans intervention : le nouveau SW s'active seul et prend la
    // main (les pages étant « réseau d'abord », la fraîcheur est immédiate à
    // la navigation suivante — aucun rechargement forcé de la page en cours).
    skipWaiting: true,
    clientsClaim: true,
    // Les anciens caches (versions précédentes) sont supprimés à l'activation.
    cleanupOutdatedCaches: true,
    runtimeCaching: [
      {
        /**
         * AUCUNE réponse d'API en cache.
         * Le cache « apis » de next-pwa gardait 24 h de réponses GET, dont
         * `auth.me` : après une déconnexion (ou une connexion) le service
         * worker resservait l'ancienne session et l'utilisateur restait
         * « connecté ». On garde le même cacheName pour remplacer la règle
         * par défaut, avec une stratégie réseau strict.
         */
        urlPattern: ({ sameOrigin, url: { pathname } }) =>
          Boolean(sameOrigin) && pathname.startsWith('/api/'),
        handler: 'NetworkOnly',
        method: 'GET',
        options: { cacheName: 'apis' },
      },
      {
        /**
         * PAGES : réseau d'abord (réponse fraîche à chaque visite en ligne),
         * cache en secours UNIQUEMENT hors ligne ou réseau très lent — et
         * expiré au bout de 10 minutes (les vieux textes ne reviennent plus).
         */
        urlPattern: ({ request }) => request.mode === 'navigate',
        handler: 'NetworkFirst',
        options: {
          cacheName: 'pages',
          networkTimeoutSeconds: 3,
          expiration: { maxEntries: 16, maxAgeSeconds: 10 * 60 },
          cacheableResponse: { statuses: [200] },
        },
      },
    ],
  },
})

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    // Le linting tourne via `npm run lint` (CI) — on ne bloque pas le build ici
    ignoreDuringBuilds: true,
  },
  serverExternalPackages: ['@node-rs/argon2', 'pg', '@electric-sql/pglite'],
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      // Cloudflare R2 / Supabase Storage (production)
      { protocol: 'https', hostname: '**.supabase.co' },
      { protocol: 'https', hostname: '**.r2.cloudflarestorage.com' },
    ],
  },
}

export default withPWA(nextConfig)
