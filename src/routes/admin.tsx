import { useState } from 'react'
import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'

import { BadgesTab } from '#/components/admin/BadgesTab.tsx'
import { OverviewTab } from '#/components/admin/OverviewTab.tsx'
import { SettingsTab } from '#/components/admin/SettingsTab.tsx'
import { UsersTab } from '#/components/admin/UsersTab.tsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#/components/ui/tabs.tsx'
import { getAdminOverview, listUsers } from '#/server/admin.ts'
import { getBadgeTypes } from '#/server/instructor.ts'

export const Route = createFileRoute('/admin')({
  beforeLoad: ({ context }) => {
    if (!context.session) throw redirect({ to: '/login' })
    if (context.session.user.role !== 'admin') throw redirect({ to: '/dashboard' })
  },
  loader: async () => {
    const [overview, users, badges] = await Promise.all([
      getAdminOverview(),
      listUsers({ data: {} }),
      getBadgeTypes(),
    ])
    return { overview, users, badges }
  },
  component: AdminPage,
})

function AdminPage() {
  const { session } = Route.useRouteContext()
  const { overview, users, badges } = Route.useLoaderData()
  const router = useRouter()
  const [tab, setTab] = useState('overview')

  if (!session) return null

  const refresh = () => router.invalidate()

  return (
    <div className="mx-auto max-w-6xl px-6 pt-32 pb-16">
      <p className="mb-3 text-sm font-semibold tracking-[0.22em] text-crimson uppercase">Admin</p>
      <h1 className="font-display text-5xl font-semibold text-balance sm:text-6xl">
        Run the <span className="text-foil">show</span>.
      </h1>
      <p className="mt-4 max-w-prose text-lg text-ink-muted">
        Manage graduates and staff, import rosters, invite everyone in, curate badge types, and set
        the date the whole countdown points to.
      </p>

      <Tabs value={tab} onValueChange={setTab} className="mt-10">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="badges">Badges</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <OverviewTab overview={overview} onNavigate={setTab} />
        </TabsContent>

        <TabsContent value="users">
          <p className="mt-6 rounded-xl border border-border bg-surface-sunken px-4 py-2.5 text-sm text-ink-muted">
            Invites send a one-tap magic link by email. Resend’s free tier caps at 100 emails/day —
            batch large cohorts across a few days.
          </p>
          <UsersTab initialUsers={users} onUsersChanged={refresh} />
        </TabsContent>

        <TabsContent value="badges">
          <BadgesTab badges={badges} onChanged={refresh} />
        </TabsContent>

        <TabsContent value="settings">
          <SettingsTab settings={overview.settings} onSaved={refresh} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
