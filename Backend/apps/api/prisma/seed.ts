import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  
  const types = ['Manicure', 'Elétrica', 'Pintura', 'Diarista']
  await prisma.serviceType.createMany({
    data: types.map((name) => ({ name })),
    skipDuplicates: true,
  })

  
  const pass = await bcrypt.hash('123456', 10)

  const providerUser = await prisma.user.upsert({
    where: { email: 'pro@demo.com' },
    update: {},
    create: {
      name: 'Pro Demo',
      email: 'pro@demo.com',
      password: pass,
      role: 'PROVIDER',
    },
  })

  const clientUser = await prisma.user.upsert({
    where: { email: 'cli@demo.com' },
    update: {},
    create: {
      name: 'Cliente Demo',
      email: 'cli@demo.com',
      password: pass,
      role: 'CLIENT',
    },
  })

  const provider = await prisma.providerProfile.upsert({
    where: { userId: providerUser.id },
    update: {},
    create: {
      userId: providerUser.id,
      bio: 'Profissional com 20 anos de experiência.',
      city: 'Maceió',
      district: 'Vergel do Lago',
      address: 'Rua Exemplo, 123',
      lat: -9.65,
      lon: -35.71,
    },
  })

  const manicureType = await prisma.serviceType.findFirst({ where: { name: 'Manicure' } })
  if (!manicureType) throw new Error('ServiceType Manicure não encontrado')

  const service = await prisma.service.upsert({
    where: { id: 'svc_seed_1' },
    update: {},
    create: {
      id: 'svc_seed_1',
      providerId: provider.id,
      typeId: manicureType.id,
      name: 'Manicure',
      description: 'Serviço de manicure excelente, profissional com 20 anos de experiência.',
      photos: {
        create: [{ url: 'https://picsum.photos/seed/manicure/600/400' }],
      },
      variations: {
        create: [
          { name: 'Pé', priceCents: 2000, durationMin: 30 },
          { name: 'Pé com pintura', priceCents: 3000, durationMin: 60 },
          { name: 'Mãos', priceCents: 2550, durationMin: 30 },
          { name: 'Mãos com pintura', priceCents: 3500, durationMin: 60 },
        ],
      },
    },
    include: { variations: true },
  })

  const weekdays = [1, 2, 3, 4, 5]
  await prisma.availabilityRule.createMany({
    data: weekdays.map((d) => ({
      providerId: provider.id,
      weekday: d,
      startTime: '09:00',
      endTime: '18:00',
    })),
    skipDuplicates: true,
  })

  console.log('Seed OK:', {
    provider: providerUser.email,
    client: clientUser.email,
    service: service.name,
    variations: service.variations.length,
  })
}

main()
  .catch((e) => {
    console.error(e)
    ;(globalThis as any).process?.exit?.(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
