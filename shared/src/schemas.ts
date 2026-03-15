import { z } from 'zod'

import {
  CLASSIFY_BY_VALUES,
  GROUP_UNIT_VALUES,
  ORDER_VALUES,
  PRIORITY_VALUES,
} from './types'

export const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(2000),
  priority: z.enum(PRIORITY_VALUES),
})

export const listTasksQuerySchema = z.object({
  classifyBy: z.enum(CLASSIFY_BY_VALUES).optional(),
  sortBy: z.enum(CLASSIFY_BY_VALUES).optional(),
  order: z.enum(ORDER_VALUES).default('desc'),
  groupUnit: z.enum(GROUP_UNIT_VALUES).default('day'),
})

export type CreateTaskInput = z.infer<typeof createTaskSchema>
export type ListTasksQueryInput = z.infer<typeof listTasksQuerySchema>
