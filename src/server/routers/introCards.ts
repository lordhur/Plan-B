import { TRPCError } from '@trpc/server'
import { z } from 'zod'
import { haversineKm } from '@/lib/utils'
import { prisma } from '../db'
import { createTRPCRouter, protectedProcedure, publicProcedure } from '../trpc'

/** Fiches de présentation — créées volontairement par les membres pour se faire des amis. */
export const introCardsRouter = createTRPCRouter({
  /** Toutes les fiches, plus récentes d'abord — priorité à la zone demandée. */
  list: publicProcedure
    .input(
      z
        .object({
          limit: z.number().int().min(1).max(60).default(40),
          /** Zone validée : cadre (région / département) ou rayon autour d'un point. */
          geo: z
            .object({
              bbox: z
                .object({
                  minLat: z.number(),
                  maxLat: z.number(),
                  minLon: z.number(),
                  maxLon: z.number(),
                })
                .optional(),
              lat: z.number().optional(),
              lon: z.number().optional(),
              radiusKm: z.number().optional(),
            })
            .optional(),
        })
        .nullish(),
    )
    .query(async ({ input }) => {
      const limit = input?.limit ?? 40
      const geo = input?.geo
      const cards = await prisma.introCard.findMany({
        orderBy: { createdAt: 'desc' },
        take: geo ? 300 : limit,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              displayName: true,
              avatarUrl: true,
              city: true,
              dateOfBirth: true,
              showAge: true,
              gender: true,
              averageRating: true,
              totalRatings: true,
              privacyLevel: true,
              // Sert uniquement au filtre de zone — jamais renvoyé au client.
              latitude: true,
              longitude: true,
            },
          },
        },
      })
      const now = new Date()
      let visible = cards.filter((c) => c.user.privacyLevel !== 'PRIVATE')
      if (geo) {
        const inZone = (c: (typeof visible)[number]) => {
          const lat = c.user.latitude
          const lon = c.user.longitude
          if (lat == null || lon == null) return false
          if (geo.bbox) {
            return (
              lat >= geo.bbox.minLat &&
              lat <= geo.bbox.maxLat &&
              lon >= geo.bbox.minLon &&
              lon <= geo.bbox.maxLon
            )
          }
          if (geo.lat != null && geo.lon != null) {
            return haversineKm(geo.lat, geo.lon, lat, lon) <= (geo.radiusKm ?? 25)
          }
          return false
        }
        // Fiches de la zone d'abord, puis complément : la liste ne se vide
        // jamais (peu de membres renseignent leurs coordonnées).
        const zoned = visible.filter(inZone)
        const rest = visible.filter((c) => !inZone(c))
        visible = [...zoned, ...rest]
      }
      return visible.slice(0, limit).map((c) => ({
        id: c.id,
        title: c.title,
        about: c.about,
        lookingFor: c.lookingFor,
        photoUrl: c.photoUrl,
        photos: c.photos,
        passions: c.passions,
        profession: c.profession,
        education: c.education,
        createdAt: c.createdAt,
        user: {
          id: c.user.id,
          firstName: c.user.firstName,
          lastName: c.user.lastName,
          displayName: c.user.displayName,
          avatarUrl: c.user.avatarUrl,
          city: c.user.city,
          age:
            c.user.showAge && c.user.dateOfBirth
              ? (() => {
                  let age = now.getFullYear() - c.user.dateOfBirth!.getFullYear()
                  const m = now.getMonth() - c.user.dateOfBirth!.getMonth()
                  if (m < 0 || (m === 0 && now.getDate() < c.user.dateOfBirth!.getDate())) age--
                  return age
                })()
              : null,
          gender: c.user.gender,
          averageRating: c.user.averageRating,
          totalRatings: c.user.totalRatings,
        },
      }))
    }),

  /** Ma fiche (ou null). */
  me: protectedProcedure.query(({ ctx }) =>
    prisma.introCard.findUnique({ where: { userId: ctx.user.id } }),
  ),

  /** Créer ou mettre à jour ma fiche. */
  upsert: protectedProcedure
    .input(
      z.object({
        title: z.string().trim().min(3, 'Titre trop court').max(80),
        about: z.string().trim().min(20, 'Décrivez-vous en 20 caractères minimum').max(2000),
        lookingFor: z.string().trim().max(200).optional().or(z.literal('')),
        photoUrl: z.string().trim().max(500).optional().or(z.literal('')),
        photos: z.array(z.string().trim().max(500)).max(6).default([]),
        passions: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
        profession: z.string().trim().max(120).optional().or(z.literal('')),
        education: z.string().trim().max(1000).optional().or(z.literal('')),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const card = await prisma.introCard.upsert({
        where: { userId: ctx.user.id },
        create: {
          userId: ctx.user.id,
          title: input.title,
          about: input.about,
          lookingFor: input.lookingFor || null,
          photoUrl: input.photoUrl || input.photos[0] || null,
          photos: input.photos,
          passions: input.passions,
          profession: input.profession || null,
          education: input.education || null,
        },
        update: {
          title: input.title,
          about: input.about,
          lookingFor: input.lookingFor || null,
          photoUrl: input.photoUrl || input.photos[0] || null,
          photos: input.photos,
          passions: input.passions,
          profession: input.profession || null,
          education: input.education || null,
        },
      })
      return card
    }),

  /** Supprimer ma fiche. */
  remove: protectedProcedure.mutation(async ({ ctx }) => {
    await prisma.introCard.deleteMany({ where: { userId: ctx.user.id } })
    return { ok: true }
  }),
})

/** Garde-fou : évite qu'un import oublié casse le typage. */
export type _IntroCardsRouter = typeof introCardsRouter
void TRPCError
