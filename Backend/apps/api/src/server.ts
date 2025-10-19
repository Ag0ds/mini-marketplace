import 'dotenv/config'
import Fastify from 'fastify'
import { prisma } from './db/prisma'
import jwtPlugin from './plugins/jwt'
import { authRoutes } from './routes/auth'
import { serviceRoutes } from './routes/services'
import { slotRoutes } from './routes/slots'
import { bookingRoutes } from './routes/bookings'
import { providerRoutes } from './routes/provider'
import { notificationRoutes } from './routes/notifications'
import cors from '@fastify/cors'

const app = Fastify({ logger: true })

app.register(cors, {
  origin: ['http://localhost:5173'], // dev do frontend
  methods: ['GET','POST','PATCH','DELETE','OPTIONS']
})

app.register(jwtPlugin)

app.get('/health', async () => {
  await prisma.$queryRaw`SELECT 1`
  return { ok: true }
})

app.register(authRoutes)
app.register(serviceRoutes)
app.register(slotRoutes)
app.register(bookingRoutes)
app.register(providerRoutes)
app.register(notificationRoutes)

const PORT = process.env.PORT ? Number(process.env.PORT) : 3001
app.listen({ port: PORT, host: '0.0.0.0' })
  .then(() => app.log.info(`API up on :${PORT}`))
  .catch((err) => {
    app.log.error(err)
    process.exit(1)
  })

