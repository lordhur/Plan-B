import { TRPCError } from '@trpc/server'
import { z } from 'zod'

import { prisma } from '../db'
import { adminProcedure, createTRPCRouter } from '../trpc'

/**
 * ROUTEUR ADMINISTRATION — dashboard réservé aux comptes `role = "admin"`.
 *
 *  - stats : compteurs clés (membres, en ligne, bannis, signalements…) ;
 *  - users : liste cherchable/filtrable avec présence (« vu il y a … ») ;
 *  - banUser / unbanUser : modération d'un compte (session coupée immédiatement) ;
 *  - deleteUser : suppression DURABLE du compte et de tout son contenu ;
 *  - events / deleteEvent : gestion des plans ;
 *  - fiches / deleteFiche : gestion des fiches de présentation (IntroCard) ;
 *  - reports / resolveReport : file de modération des signalements.
 */

/** Fenêtre de présence : « en ligne » = vu il y a moins de 5 minutes. */
const ONLINE_WINDOW_MS = 5 * 60 * 1000
const onlineSince = () => new Date(Date.now() - ONLINE_WINDOW_MS)

/**
 * Vérifie la cible d'une action de modération : jamais sur soi-même ni sur
 * un autre administrateur.
 */
async function requireBanTarget(ctxUserId: string, id: string) {
  if (id === ctxUserId) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Action impossible sur votre propre compte',
    })
  }
  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true },
  })
  if (!target) throw new TRPCError({ code: 'NOT_FOUND', message: 'Membre introuvable' })
  if (target.role === 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Action impossible sur un administrateur' })
  }
  return target
}

export const adminRouter = createTRPCRouter({
  stats: adminProcedure.query(async () => {
    const [users, online, banned, unverified, reports, events, upcoming, fiches] =
      await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { lastSeenAt: { gte: onlineSince() } } }),
        prisma.user.count({ where: { isBanned: true } }),
        prisma.user.count({ where: { emailVerified: false } }),
        prisma.report.count({ where: { status: 'PENDING' } }),
        prisma.event.count(),
        prisma.event.count({ where: { status: 'UPCOMING' } }),
        prisma.introCard.count(),
      ])
    return { users, online, banned, unverified, reports, events, upcoming, fiches }
  }),

  users: adminProcedure
    .input(
      z.object({
        q: z.string().trim().max(120).optional(),
        filter: z.enum(['all', 'online', 'banned']).default('all'),
        limit: z.number().int().min(1).max(100).default(60),
      }),
    )
    .query(async ({ input }) => {
      const where: Record<string, unknown> = {}
      if (input.filter === 'online') where.lastSeenAt = { gte: onlineSince() }
      if (input.filter === 'banned') where.isBanned = true
      if (input.q) {
        where.OR = [
          { email: { contains: input.q, mode: 'insensitive' } },
          { firstName: { contains: input.q, mode: 'insensitive' } },
          { lastName: { contains: input.q, mode: 'insensitive' } },
          { displayName: { contains: input.q, mode: 'insensitive' } },
        ]
      }
      return prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          displayName: true,
          avatarUrl: true,
          city: true,
          role: true,
          isBanned: true,
          banReason: true,
          emailVerified: true,
          trustScore: true,
          createdAt: true,
          lastSeenAt: true,
          _count: { select: { organizedEvents: true } },
        },
        // Les plus récemment actifs d'abord (les jamais vus en dernier).
        orderBy: [{ lastSeenAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
        take: input.limit,
      })
    }),

  banUser: adminProcedure
    .input(z.object({ id: z.string(), reason: z.string().trim().max(500).optional() }))
    .mutation(async ({ ctx, input }) => {
      await requireBanTarget(ctx.user.id, input.id)
      await prisma.user.update({
        where: { id: input.id },
        data: {
          isBanned: true,
          isActive: false,
          banReason: input.reason || 'Violation des règles Plan B',
        },
      })
      return { ok: true }
    }),

  unbanUser: adminProcedure.input(z.object({ id: z.string() })).mutation(async ({ input }) => {
    await prisma.user.update({
      where: { id: input.id },
      data: { isBanned: false, isActive: true, banReason: null },
    })
    return { ok: true }
  }),

  /**
   * Suppression DURABLE d'un compte. Les FK sans cascade (plans organisés,
   * pages possédées, DM, signalements, forum, médias, covoiturage, abonnement,
   * leaderboard) sont purgées d'abord ; tout le reste part en cascade Prisma.
   */
  deleteUser: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await requireBanTarget(ctx.user.id, input.id)
      const pages = await prisma.page.findMany({
        where: { ownerId: input.id },
        select: { id: true },
      })
      const pageIds = pages.map((p) => p.id)
      await prisma.$transaction([
        // Plans du compte (et de ses pages) — cascades tous leurs enfants.
        prisma.event.deleteMany({
          where: {
            OR: [
              { organizerId: input.id },
              ...(pageIds.length ? [{ pageId: { in: pageIds } }] : []),
            ],
          },
        }),
        // Covoiturage sur les plans d'autres organisateurs.
        prisma.carpoolOffer.deleteMany({ where: { driverId: input.id } }),
        prisma.carpoolRequest.deleteMany({ where: { passengerId: input.id } }),
        // Forum.
        prisma.forumReply.deleteMany({ where: { authorId: input.id } }),
        prisma.forumPost.deleteMany({ where: { authorId: input.id } }),
        // Médias uploadés dans les albums d'événements.
        prisma.media.deleteMany({ where: { uploaderId: input.id } }),
        // Signalements émis ou reçus.
        prisma.report.deleteMany({
          where: { OR: [{ reporterId: input.id }, { reportedId: input.id }] },
        }),
        prisma.subscription.deleteMany({ where: { userId: input.id } }),
        prisma.leaderboardEntry.deleteMany({ where: { userId: input.id } }),
        // Messages privés envoyés et reçus.
        prisma.directMessage.deleteMany({
          where: { OR: [{ senderId: input.id }, { receiverId: input.id }] },
        }),
        // Pages possédées (abonnements de page en cascade).
        ...(pageIds.length ? [prisma.page.deleteMany({ where: { id: { in: pageIds } } })] : []),
        // Le reste part en cascade (photos, stories, amis, badges, fiches…).
        prisma.user.delete({ where: { id: input.id } }),
      ])
      return { ok: true }
    }),

  events: adminProcedure
    .input(
      z.object({
        q: z.string().trim().max(120).optional(),
        limit: z.number().int().min(1).max(100).default(60),
      }),
    )
    .query(async ({ input }) => {
      return prisma.event.findMany({
        where: input.q ? { title: { contains: input.q, mode: 'insensitive' as const } } : undefined,
        select: {
          id: true,
          title: true,
          city: true,
          startDate: true,
          status: true,
          visibility: true,
          isFree: true,
          price: true,
          organizer: {
            select: { firstName: true, lastName: true, displayName: true },
          },
        },
        orderBy: { startDate: 'desc' },
        take: input.limit,
      })
    }),

  /** Suppression d'un plan — toutes les tables liées partent en cascade. */
  deleteEvent: adminProcedure.input(z.object({ id: z.string() })).mutation(async ({ input }) => {
    await prisma.event.delete({ where: { id: input.id } })
    return { ok: true }
  }),

  fiches: adminProcedure
    .input(
      z.object({
        q: z.string().trim().max(120).optional(),
        limit: z.number().int().min(1).max(100).default(60),
      }),
    )
    .query(async ({ input }) => {
      return prisma.introCard.findMany({
        where: input.q
          ? {
              OR: [
                { title: { contains: input.q, mode: 'insensitive' as const } },
                { about: { contains: input.q, mode: 'insensitive' as const } },
              ],
            }
          : undefined,
        select: {
          id: true,
          title: true,
          about: true,
          photoUrl: true,
          profession: true,
          createdAt: true,
          user: { select: { firstName: true, lastName: true, displayName: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: input.limit,
      })
    }),

  /** Suppression d'une fiche de présentation (IntroCard). */
  deleteFiche: adminProcedure.input(z.object({ id: z.string() })).mutation(async ({ input }) => {
    await prisma.introCard.delete({ where: { id: input.id } })
    return { ok: true }
  }),

  reports: adminProcedure
    .input(
      z.object({
        status: z.enum(['PENDING', 'RESOLVED', 'DISMISSED']).default('PENDING'),
        limit: z.number().int().min(1).max(100).default(60),
      }),
    )
    .query(async ({ input }) => {
      const reports = await prisma.report.findMany({
        where: { status: input.status },
        include: {
          reporter: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              displayName: true,
              isBanned: true,
            },
          },
          reported: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              displayName: true,
              avatarUrl: true,
              isBanned: true,
              email: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: input.limit,
      })
      // Report.eventId est une référence libre (sans FK) → titres chargés à part.
      const eventIds = [...new Set(reports.map((r) => r.eventId).filter(Boolean))] as string[]
      const events = eventIds.length
        ? await prisma.event.findMany({
            where: { id: { in: eventIds } },
            select: { id: true, title: true, city: true },
          })
        : []
      const eventsById = Object.fromEntries(events.map((e) => [e.id, e]))
      return { reports, eventsById }
    }),

  resolveReport: adminProcedure
    .input(z.object({ id: z.string(), status: z.enum(['RESOLVED', 'DISMISSED']) }))
    .mutation(async ({ input }) => {
      await prisma.report.update({
        where: { id: input.id },
        data: { status: input.status, resolvedAt: new Date() },
      })
      return { ok: true }
    }),
})
