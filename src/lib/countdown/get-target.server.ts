import { createServerFn } from '@tanstack/react-start'

import { db } from '#/db/index.ts'

export interface CountdownTarget {
  targetIso: string
  serverNow: number
  intakeName: string
  welcomeMessage: string
}

export const getCountdownTarget = createServerFn().handler(async (): Promise<CountdownTarget> => {
  const settings = await db.query.siteSettings.findFirst()
  return {
    targetIso: (settings?.graduationDate ?? new Date('2026-08-30T15:00:00Z')).toISOString(),
    serverNow: Date.now(),
    intakeName: settings?.intakeName ?? 'ITI — Class of 2026',
    welcomeMessage:
      settings?.welcomeMessage ?? 'The countdown to the cap toss has begun.',
  }
})
