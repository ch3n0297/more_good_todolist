import type { GroupUnit } from '@todo/shared'

export function toIso(date: Date): string {
  return date.toISOString()
}

export function diffSeconds(fromIso: string, toIsoTime: string): number {
  const from = new Date(fromIso).getTime()
  const to = new Date(toIsoTime).getTime()
  return Math.max(0, Math.floor((to - from) / 1000))
}

export function toGroupKey(iso: string, unit: GroupUnit): string {
  const d = new Date(iso)
  const year = d.getFullYear()
  const month = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  if (unit === 'month') {
    return `${year}-${month}`
  }
  return `${year}-${month}-${day}`
}
