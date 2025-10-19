export type Interval = { start: number; end: number }

export function parseHHMM(s: string): number {
  const [h, m] = s.split(':').map(Number)
  return h * 60 + m
}

export function dayStartEnd(date: string) {
  const start = new Date(`${date}T00:00:00.000Z`)
  const end = new Date(`${date}T23:59:59.999Z`)
  return { start, end }
}

export function subtractIntervals(free: Interval[], block: Interval[]): Interval[] {
  let result = [...free]
  for (const b of block) {
    const next: Interval[] = []
    for (const f of result) {
      if (b.end <= f.start || b.start >= f.end) {
        next.push(f)
      } else {
        if (b.start > f.start) next.push({ start: f.start, end: b.start })
        if (b.end < f.end) next.push({ start: b.end, end: f.end })
      }
    }
    result = next
  }
  return result.filter(i => i.end - i.start > 0)
}

export function mergeIntervals(items: Interval[]): Interval[] {
  if (items.length === 0) return []
  const sorted = items.slice().sort((a,b)=>a.start-b.start)
  const out: Interval[] = [sorted[0]]
  for (let i=1;i<sorted.length;i++){
    const last = out[out.length-1]
    const cur = sorted[i]
    if (cur.start <= last.end) last.end = Math.max(last.end, cur.end)
    else out.push({ ...cur })
  }
  return out
}
