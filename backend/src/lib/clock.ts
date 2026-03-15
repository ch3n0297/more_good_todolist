import type { Clock } from '@/domain/task-model'

export class SystemClock implements Clock {
  now(): Date {
    return new Date()
  }
}

