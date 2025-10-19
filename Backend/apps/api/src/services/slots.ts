import { prisma } from '../db/prisma'
import { ensureRedis } from '../lib/redis'
import { parseHHMM, dayStartEnd, subtractIntervals, mergeIntervals, Interval } from '../lib/time'

const STEP_MIN = 15

export async function getSlotsForVariation(variationId: string, date: string) {
  const variation = await prisma.serviceVariation.findUnique({
    where: { id: variationId },
    include: { service: { include: { provider: true } } }
  })
  if (!variation) throw new Error('Variation not found')
  const providerId = variation.service.providerId

  const r = await ensureRedis()
  const cacheKey = `slots:${providerId}:${variationId}:${date}:${variation.durationMin}`
  const cached = await r.get(cacheKey)
  if (cached) return JSON.parse(cached) as string[]

  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay()
  const rules = await prisma.availabilityRule.findMany({ where: { providerId, weekday } })
  let windows: Interval[] = rules.map(rule => ({
    start: parseHHMM(rule.startTime),
    end: parseHHMM(rule.endTime)
  }))

  const { start: dayStart, end: dayEnd } = dayStartEnd(date)
  const ex = await prisma.availabilityException.findMany({
    where: { providerId, date: { gte: dayStart, lte: dayEnd } }
  })
  for (const e of ex) {
    if (e.type === 'CLOSE') {
      if (!e.startTime || !e.endTime) {
        windows = []
      } else {
        const closeInt: Interval = { start: parseHHMM(e.startTime), end: parseHHMM(e.endTime) }
        windows = subtractIntervals(windows, [closeInt])
      }
    } else if (e.type === 'OPEN' && e.startTime && e.endTime) {
      windows.push({ start: parseHHMM(e.startTime), end: parseHHMM(e.endTime) })
      windows = mergeIntervals(windows)
    }
  }

  if (windows.length === 0) {
    await r.setex(cacheKey, 300, JSON.stringify([]))
    return []
  }

  const bookings = await prisma.booking.findMany({
    where: {
      providerId,
      status: 'CONFIRMED',
      startAt: { lt: dayEnd },
      endAt:   { gt: dayStart }
    },
    select: { startAt: true, endAt: true }
  })
  const booked: Interval[] = bookings.map(b => {
    const startMin = Math.max(0, Math.floor((b.startAt.getTime() - dayStart.getTime()) / 60000))
    const endMin = Math.min(24*60, Math.ceil((b.endAt.getTime() - dayStart.getTime()) / 60000))
    return { start: startMin, end: endMin }
  })

  const freeAfterBookings = subtractIntervals(windows, booked)

  const duration = variation.durationMin
  const slotsISO: string[] = []
  for (const w of freeAfterBookings) {
    let t = w.start
    while (t + duration <= w.end) {
      const start = new Date(dayStart.getTime() + t * 60000)
      slotsISO.push(start.toISOString())
      t += STEP_MIN
    }
  }

  await r.setex(cacheKey, 300, JSON.stringify(slotsISO))
  return slotsISO
}

export async function invalidateSlotsCache(providerId: string, variationId: string, date: string, durationMin: number) {
  const r = await ensureRedis()
  const key = `slots:${providerId}:${variationId}:${date}:${durationMin}`
  await r.del(key)
}
