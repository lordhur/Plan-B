import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  // Phase de préparation : rien n'est public (le middleware renvoie
  // aussi un 403). À la publication, réautoriser les pages voulues.
  return {
    rules: [
      {
        userAgent: '*',
        disallow: '/',
      },
    ],
  }
}
