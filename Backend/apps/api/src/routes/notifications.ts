import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../db/prisma'

export async function notificationRoutes(app: FastifyInstance) {
  app.get('/me/notifications', { preHandler: [app.auth] }, async (req: any) => {
    const items = await prisma.notification.findMany({
      where: { userId: req.user.sub },
      orderBy: { createdAt: 'desc' },
      take: 50,
    })
    const unread = items.filter(n => !n.readAt).length
    return { unread, items }
  })

  app.post('/me/notifications/:id/read', { preHandler: [app.auth] }, async (req: any, reply) => {
    const { id } = z.object({ id: z.string() }).parse(req.params)
    const n = await prisma.notification.findUnique({ where: { id } })
    if (!n || n.userId !== req.user.sub) return reply.code(404).send({ message: 'Notificação não encontrada' })
    const updated = await prisma.notification.update({ where: { id }, data: { readAt: new Date() } })
    return updated
  })
}
