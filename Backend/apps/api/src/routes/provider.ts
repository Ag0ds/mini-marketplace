import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../db/prisma'

export async function providerRoutes(app: FastifyInstance) {

  app.get('/me/provider', { preHandler: [app.auth] }, async (req: any, reply) => {
    const profile = await prisma.providerProfile.findUnique({
      where: { userId: req.user.sub },
      include: {
        services: {
          include: {
            type: true,
            photos: true,
            variations: true,
          },
          orderBy: { name: 'asc' },
        },
        availabilityRules: true,
        availabilityExceptions: true,
      },
    })
    if (!profile) return reply.code(403).send({ message: 'Não é prestador' })
    return profile
  })

  app.patch('/me/provider', { preHandler: [app.auth] }, async (req: any, reply) => {
    const body = z.object({
      bio: z.string().nullable().optional(),
      city: z.string().nullable().optional(),
      district: z.string().nullable().optional(),
      address: z.string().nullable().optional(),
      lat: z.number().nullable().optional(),
      lon: z.number().nullable().optional(),
    }).parse(req.body)

    const exists = await prisma.providerProfile.findUnique({ where: { userId: req.user.sub } })
    if (!exists) return reply.code(403).send({ message: 'Não é prestador' })

    const updated = await prisma.providerProfile.update({
      where: { userId: req.user.sub },
      data: body,
    })
    return updated
  })

  app.post('/me/provider/services', { preHandler: [app.auth] }, async (req: any, reply) => {
    const body = z.object({
      typeId: z.number(),
      name: z.string().min(2),
      description: z.string().min(5),
      photos: z.array(z.string().url()).optional().default([]),
    }).parse(req.body)

    const provider = await prisma.providerProfile.findUnique({ where: { userId: req.user.sub } })
    if (!provider) return reply.code(403).send({ message: 'Não é prestador' })

    const created = await prisma.service.create({
      data: {
        providerId: provider.id,
        typeId: body.typeId,
        name: body.name,
        description: body.description,
        photos: { create: body.photos.map((url) => ({ url })) },
      },
      include: { photos: true, type: true, variations: true },
    })
    return created
  })

  app.patch('/me/provider/services/:id', { preHandler: [app.auth] }, async (req: any, reply) => {
    const { id } = z.object({ id: z.string() }).parse(req.params)
    const body = z.object({
      typeId: z.number().optional(),
      name: z.string().min(2).optional(),
      description: z.string().min(5).optional(),
      photos: z.array(z.string().url()).optional(),
    }).parse(req.body)

    const provider = await prisma.providerProfile.findUnique({ where: { userId: req.user.sub } })
    if (!provider) return reply.code(403).send({ message: 'Não é prestador' })

    const svc = await prisma.service.findUnique({ where: { id } })
    if (!svc || svc.providerId !== provider.id) return reply.code(404).send({ message: 'Serviço não encontrado' })

    const updated = await prisma.service.update({
      where: { id },
      data: {
        ...(body.typeId ? { typeId: body.typeId } : {}),
        ...(body.name ? { name: body.name } : {}),
        ...(body.description ? { description: body.description } : {}),
        ...(body.photos
          ? {
              photos: {
                deleteMany: { serviceId: id },
                create: body.photos.map((url) => ({ url })),
              },
            }
          : {}),
      },
      include: { photos: true, type: true, variations: true },
    })
    return updated
  })

  app.delete('/me/provider/services/:id', { preHandler: [app.auth] }, async (req: any, reply) => {
    const { id } = z.object({ id: z.string() }).parse(req.params)
    const provider = await prisma.providerProfile.findUnique({ where: { userId: req.user.sub } })
    if (!provider) return reply.code(403).send({ message: 'Não é prestador' })

    const svc = await prisma.service.findUnique({ where: { id } })
    if (!svc || svc.providerId !== provider.id) return reply.code(404).send({ message: 'Serviço não encontrado' })

    const hasFuture = await prisma.booking.findFirst({
      where: { serviceId: id, status: 'CONFIRMED', startAt: { gt: new Date() } },
    })
    if (hasFuture) return reply.code(400).send({ message: 'Há reservas futuras para este serviço' })

    await prisma.servicePhoto.deleteMany({ where: { serviceId: id } })
    await prisma.serviceVariation.deleteMany({ where: { serviceId: id } })
    await prisma.service.delete({ where: { id } })
    return { ok: true }
  })

  app.post('/me/provider/services/:id/variations', { preHandler: [app.auth] }, async (req: any, reply) => {
    const { id } = z.object({ id: z.string() }).parse(req.params)
    const body = z.object({
      name: z.string().min(2),
      priceCents: z.number().int().nonnegative(),
      durationMin: z.number().int().positive(),
      multiDay: z.boolean().optional().default(false),
    }).parse(req.body)

    const provider = await prisma.providerProfile.findUnique({ where: { userId: req.user.sub } })
    if (!provider) return reply.code(403).send({ message: 'Não é prestador' })

    const svc = await prisma.service.findUnique({ where: { id } })
    if (!svc || svc.providerId !== provider.id) return reply.code(404).send({ message: 'Serviço não encontrado' })

    const created = await prisma.serviceVariation.create({
      data: { serviceId: id, ...body },
    })
    return created
  })

  app.patch('/me/provider/variations/:varId', { preHandler: [app.auth] }, async (req: any, reply) => {
    const { varId } = z.object({ varId: z.string() }).parse(req.params)
    const body = z.object({
      name: z.string().min(2).optional(),
      priceCents: z.number().int().nonnegative().optional(),
      durationMin: z.number().int().positive().optional(),
      multiDay: z.boolean().optional(),
    }).parse(req.body)

    const variation = await prisma.serviceVariation.findUnique({ where: { id: varId }, include: { service: true } })
    if (!variation) return reply.code(404).send({ message: 'Variação não encontrada' })

    const provider = await prisma.providerProfile.findUnique({ where: { userId: req.user.sub } })
    if (!provider || variation.service.providerId !== provider.id) return reply.code(403).send({ message: 'Sem permissão' })

    const updated = await prisma.serviceVariation.update({ where: { id: varId }, data: body })
    return updated
  })

  app.delete('/me/provider/variations/:varId', { preHandler: [app.auth] }, async (req: any, reply) => {
    const { varId } = z.object({ varId: z.string() }).parse(req.params)
    const variation = await prisma.serviceVariation.findUnique({ where: { id: varId }, include: { service: true } })
    if (!variation) return reply.code(404).send({ message: 'Variação não encontrada' })

    const provider = await prisma.providerProfile.findUnique({ where: { userId: req.user.sub } })
    if (!provider || variation.service.providerId !== provider.id) return reply.code(403).send({ message: 'Sem permissão' })

    const hasFuture = await prisma.booking.findFirst({
      where: { variationId: varId, status: 'CONFIRMED', startAt: { gt: new Date() } },
    })
    if (hasFuture) return reply.code(400).send({ message: 'Há reservas futuras para esta variação' })

    await prisma.serviceVariation.delete({ where: { id: varId } })
    return { ok: true }
  })

  app.post('/me/provider/availability/rules', { preHandler: [app.auth] }, async (req: any, reply) => {
    const body = z.object({
      weekday: z.number().int().min(0).max(6),
      startTime: z.string().regex(/^\d{2}:\d{2}$/),
      endTime: z.string().regex(/^\d{2}:\d{2}$/),
    }).parse(req.body)

    const provider = await prisma.providerProfile.findUnique({ where: { userId: req.user.sub } })
    if (!provider) return reply.code(403).send({ message: 'Não é prestador' })

    const created = await prisma.availabilityRule.create({
      data: { providerId: provider.id, ...body },
    })
    return created
  })

  app.delete('/me/provider/availability/rules/:id', { preHandler: [app.auth] }, async (req: any) => {
    const { id } = z.object({ id: z.string() }).parse(req.params)
    await prisma.availabilityRule.delete({ where: { id } })
    return { ok: true }
  })

  app.post('/me/provider/availability/exceptions', { preHandler: [app.auth] }, async (req: any, reply) => {
    const body = z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      type: z.enum(['OPEN', 'CLOSE']),
      startTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
      endTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
    }).parse(req.body)

    const provider = await prisma.providerProfile.findUnique({ where: { userId: req.user.sub } })
    if (!provider) return reply.code(403).send({ message: 'Não é prestador' })

    const created = await prisma.availabilityException.create({
      data: {
        providerId: provider.id,
        date: new Date(body.date + 'T00:00:00.000Z'),
        type: body.type,
        startTime: body.startTime ?? null,
        endTime: body.endTime ?? null,
      },
    })
    return created
  })

  app.delete('/me/provider/availability/exceptions/:id', { preHandler: [app.auth] }, async (req: any) => {
    const { id } = z.object({ id: z.string() }).parse(req.params)
    await prisma.availabilityException.delete({ where: { id } })
    return { ok: true }
  })
}
