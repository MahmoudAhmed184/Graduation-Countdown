import { createFileRoute, redirect } from '@tanstack/react-router'
import { Heart, Image as ImageIcon, UserRound } from 'lucide-react'

import { MemoriesTab } from '#/components/dashboard/MemoriesTab.tsx'
import { ProfileTab } from '#/components/dashboard/ProfileTab.tsx'
import { WallTab } from '#/components/dashboard/WallTab.tsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#/components/ui/tabs.tsx'
import { getMyDashboard } from '#/server/student.ts'

const roleLabel: Record<string, string> = {
  admin: 'Administrator',
  instructor: 'Instructor',
  student: 'Student',
}

export const Route = createFileRoute('/dashboard')({
  beforeLoad: ({ context }) => {
    if (!context.session) throw redirect({ to: '/login' })
  },
  loader: () => getMyDashboard(),
  component: DashboardPage,
})

function DashboardPage() {
  const data = Route.useLoaderData()
  const { session } = Route.useRouteContext()
  if (!session || !data) return null

  const isStudent = data.role === 'student'

  return (
    <div className="mx-auto max-w-4xl px-6 pt-32 pb-16">
      <p className="mb-3 text-sm font-semibold tracking-[0.22em] text-crimson uppercase">
        Your space
      </p>
      <h1 className="font-display text-5xl font-semibold text-balance sm:text-6xl">
        Welcome back, <span className="text-foil">{data.name.split(' ')[0]}</span>.
      </h1>
      <p className="mt-4 max-w-prose text-lg text-ink-muted">
        Signed in as <span className="text-ink">{roleLabel[data.role] ?? data.role}</span>.
        {isStudent
          ? ' Shape your graduation card, sign your friends’ walls, and preserve memories.'
          : ' Sign your students’ walls and read the notes left for you.'}
      </p>

      <div className="mt-10">
        <Tabs defaultValue={isStudent ? 'profile' : 'wall'}>
          <TabsList className="glass h-auto flex-wrap gap-1 rounded-full p-1.5">
            {isStudent ? (
              <TabsTrigger value="profile" className="gap-1.5 rounded-full px-4 py-2">
                <UserRound className="size-4" /> Profile
              </TabsTrigger>
            ) : null}
            <TabsTrigger value="wall" className="gap-1.5 rounded-full px-4 py-2">
              <Heart className="size-4" /> Wall of Love
            </TabsTrigger>
            {isStudent ? (
              <TabsTrigger value="memories" className="gap-1.5 rounded-full px-4 py-2">
                <ImageIcon className="size-4" /> Memories
              </TabsTrigger>
            ) : null}
          </TabsList>

          {isStudent ? (
            <TabsContent value="profile" className="mt-8">
              <ProfileTab data={data} />
            </TabsContent>
          ) : null}

          <TabsContent value="wall" className="mt-8">
            <WallTab data={data} />
          </TabsContent>

          {isStudent ? (
            <TabsContent value="memories" className="mt-8">
              <MemoriesTab data={data} />
            </TabsContent>
          ) : null}
        </Tabs>
      </div>
    </div>
  )
}
