import fp from 'fastify-plugin'
import fastifyJwt from 'fastify-jwt'
import type { FastifyInstance } from 'fastify'

export default fp(async (app: FastifyInstance) => {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET ausente no .env')
  app.register(fastifyJwt, { secret })
  app.decorate('auth', async (req: any, _res: any) => {
    await req.jwtVerify()
  })
})

declare module 'fastify' {
  interface FastifyInstance {
    auth: (req: any, res: any) => Promise<void>
  }
  interface FastifyRequest {
    user?: { sub: string; role: 'CLIENT' | 'PROVIDER' }
  }
}
