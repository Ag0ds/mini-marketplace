import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../db/prisma'
import { getSlotsForVariation } from '../services/slots'

export async function slotRoutes(app: FastifyInstance) {
  app.get('/services/:id/variations/:varId/slots', async (req, reply) => {
    const params = z.object({ id: z.string(), varId: z.string() }).parse(req.params)
    const query = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(req.query)
    const variation = await prisma.serviceVariation.findUnique({
      where: { id: params.varId },
      include: { service: true }
    })
    if (!variation || variation.serviceId !== params.id) {
      return reply.code(404).send({ message: 'Variação não encontrada para este serviço' })
    }

    const slots = await getSlotsForVariation(params.varId, query.date)
    return slots
  })
}
