import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../db/prisma'

export async function serviceRoutes(app: FastifyInstance) {
  app.get('/service-types', async () => {
    const types = await prisma.serviceType.findMany({ orderBy: { name: 'asc' } })
    return types
  })

  app.get('/services', async (req) => {
    const q = (req.query as any).q as string | undefined
    const typeId = (req.query as any).typeId ? Number((req.query as any).typeId) : undefined
    const city = (req.query as any).city as string | undefined
    const district = (req.query as any).district as string | undefined

    const services = await prisma.service.findMany({
      where: {
        ...(typeId ? { typeId } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { description: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
        ...(city || district
          ? {
              provider: {
                ...(city ? { city: { equals: city, mode: 'insensitive' } } : {}),
                ...(district ? { district: { equals: district, mode: 'insensitive' } } : {}),
              },
            }
          : {}),
      },
      include: {
        provider: true,
        type: true,
        variations: true,
        photos: true,
      },
      orderBy: { name: 'asc' },
      take: 50,
    })

    return services
  })

  app.get('/services/:id', async (req, reply) => {
    const params = z.object({ id: z.string() }).parse(req.params)
    const svc = await prisma.service.findUnique({
      where: { id: params.id },
      include: {
        provider: { include: { user: true } }, 
        type: true,
        variations: true,
        photos: true,
      },
    })
    if (!svc) return reply.code(404).send({ message: 'Serviço não encontrado' })
    return svc
  })
}
