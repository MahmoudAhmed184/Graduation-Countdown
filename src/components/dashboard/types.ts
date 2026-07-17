import type { getMyDashboard } from '#/server/student.ts'

export type DashboardData = NonNullable<Awaited<ReturnType<typeof getMyDashboard>>>
