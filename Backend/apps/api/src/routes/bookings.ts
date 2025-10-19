import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../db/prisma'
import { invalidateSlotsCache } from '../services/slots'

export async function bookingRoutes(app: FastifyInstance) {
  app.post('/bookings', { preHandler: [app.auth] }, async (req: any, reply) => {
    const body = z.object({
      variationId: z.string(),
      startAt: z.string().datetime()
    }).parse(req.body)

    const v = await prisma.serviceVariation.findUnique({
      where: { id: body.variationId },
      include: {
        service: { include: { provider: { include: { user: true } } } },
      }
    })
    if (!v) return reply.code(404).send({ message: 'Variação não encontrada' })

    const start = new Date(body.startAt)
    const end = new Date(start.getTime() + v.durationMin * 60_000)

    try {
      const b = await prisma.booking.create({
        data: {
          clientId: req.user.sub,
          providerId: v.service.providerId,
          serviceId: v.serviceId,
          variationId: v.id,
          startAt: start,
          endAt: end,
          status: 'CONFIRMED'
        }
      })
      await prisma.notification.create({
        data: {
          userId: v.service.provider.userId,
          type: 'BOOKING_CREATED',
          payload: {
            bookingId: b.id,
            startAt: b.startAt,
            serviceId: b.serviceId,
            variationId: b.variationId,
            clientId: req.user.sub
          }
        }
      })

      const date = start.toISOString().slice(0,10)
      await invalidateSlotsCache(v.service.providerId, v.id, date, v.durationMin)

      return b
    } catch (e: any) {
      return reply.code(409).send({ message: 'Horário indisponível (sobreposição de agenda).' })
    }
  })

  app.get('/me/bookings', { preHandler: [app.auth] }, async (req: any) => {
    return prisma.booking.findMany({
      where: { clientId: req.user.sub },
      orderBy: { startAt: 'desc' },
      include: {
        service: { include: { provider: { include: { user: true } }, type: true } },
        variation: true
      },
      take: 100
    })
  })

  app.get('/me/provider/bookings', { preHandler: [app.auth] }, async (req: any, reply) => {
    const provider = await prisma.providerProfile.findUnique({ where: { userId: req.user.sub } })
    if (!provider) return reply.code(403).send({ message: 'Não é prestador' })

    return prisma.booking.findMany({
      where: { providerId: provider.id },
      orderBy: { startAt: 'desc' },
      include: {
        client: true,
        service: { include: { type: true } },
        variation: true
      },
      take: 100
    })
  })

  app.post('/bookings/:id/cancel', { preHandler: [app.auth] }, async (req: any, reply) => {
    const { id } = z.object({ id: z.string() }).parse(req.params)

    const b = await prisma.booking.findUnique({
      where: { id },
      include: {
        variation: {
          include: {
            service: { include: { provider: { include: { user: true } } } }
          }
        }
      }
    })
    if (!b) return reply.code(404).send({ message: 'Reserva não encontrada' })
    const providerId = b.providerId
    const isClient = b.clientId === req.user.sub

    const myProvider = await prisma.providerProfile.findUnique({ where: { userId: req.user.sub } })
    const isProviderOwner = myProvider?.id === providerId

    if (!isClient && !isProviderOwner) return reply.code(403).send({ message: 'Sem permissão' })
    if (b.status === 'CANCELED') return reply.send(b)

    const updated = await prisma.booking.update({ where: { id }, data: { status: 'CANCELED' } })

    const providerUserId = b.variation.service.provider.userId
    await prisma.notification.create({
      data: {
        userId: providerUserId,
        type: 'BOOKING_CANCELED',
        payload: { bookingId: b.id, canceledBy: req.user.sub }
      }
    })
    if (isProviderOwner && b.clientId !== req.user.sub) {
      await prisma.notification.create({
        data: {
          userId: b.clientId,
          type: 'BOOKING_CANCELED',
          payload: { bookingId: b.id, canceledBy: req.user.sub }
        }
      })
    }

    const date = b.startAt.toISOString().slice(0,10)
    await invalidateSlotsCache(providerId, b.variationId, date, b.variation.durationMin)

    return updated
  })
}
