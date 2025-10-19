import { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { prisma } from '../db/prisma'
import bcrypt from 'bcryptjs'

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['CLIENT', 'PROVIDER']),
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
})

export async function authRoutes(app: FastifyInstance) {
  app.post('/auth/register', async (req, reply) => {
    const body = registerSchema.parse(req.body)
    const exists = await prisma.user.findUnique({ where: { email: body.email } })
    if (exists) return reply.code(409).send({ message: 'Email já cadastrado' })

    const hash = await bcrypt.hash(body.password, 10)
    const user = await prisma.user.create({
      data: {
        name: body.name,
        email: body.email,
        password: hash,
        role: body.role,
      },
    })

    if (user.role === 'PROVIDER') {
      await prisma.providerProfile.create({
        data: { userId: user.id, bio: null, city: null, district: null, address: null },
      })
    }

    const token = (app as any).jwt.sign({ sub: user.id, role: user.role })
    return reply.send({ token })
  })

  app.post('/auth/login', async (req, reply) => {
    const body = loginSchema.parse(req.body)
    const user = await prisma.user.findUnique({ where: { email: body.email } })
    if (!user) return reply.code(401).send({ message: 'Credenciais inválidas' })
    const ok = await bcrypt.compare(body.password, user.password)
    if (!ok) return reply.code(401).send({ message: 'Credenciais inválidas' })
    const token = (app as any).jwt.sign({ sub: user.id, role: user.role })
    return reply.send({ token })
  })
}
