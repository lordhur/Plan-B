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
  reloadOnOnline: true,
  fallbacks: {
    document: '/offline',
  },
  workboxOptions: {
    // Mise à jour automatique : la nouvelle version s'active seule et prend
    // la main, pwa-register.ts recharge la page une fois pour la servir
    // (spec : l'application se met à jour sans intervention).
    skipWaiting: true,
    clientsClaim: true,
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
         * cache en secours uniquement hors ligne (timeout 3 s). Remplace la
         * stratégie agressive qui resservait les vieilles pages au téléphone.
         */
        urlPattern: ({ request }) => request.mode === 'navigate',
        handler: 'NetworkFirst',
        options: {
          cacheName: 'pages',
          networkTimeoutSeconds: 3,
          expiration: { maxEntries: 32, maxAgeSeconds: 24 * 60 * 60 },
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
