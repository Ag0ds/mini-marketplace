import Redis from 'ioredis'

const url = process.env.REDIS_URL ?? 'redis://127.0.0.1:6379'
export const redis = new Redis(url, { lazyConnect: true })

export async function ensureRedis() {
  if (redis.status === 'end' || redis.status === 'wait') await redis.connect()
  return redis
}
