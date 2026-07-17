import { useEffect, useState } from 'react'
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
  useLocation,
} from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { motion } from 'motion/react'

import { SiteFooter } from '#/components/layout/SiteFooter.tsx'
import { SiteHeader } from '#/components/layout/SiteHeader.tsx'
import { Toaster } from '#/components/ui/sonner.tsx'
import { getSessionFn } from '#/lib/auth/session.ts'
import { ThemeProvider } from '#/lib/theme/ThemeProvider.tsx'
import { getThemeCookie } from '#/lib/theme/theme-cookie.ts'

import appCss from '../styles.css?url'

// stamps .dark before first paint when no explicit cookie exists
const systemThemeScript = `try{if(matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.classList.add('dark')}catch(e){}`

export const Route = createRootRoute({
  // Resolve the session once at the top of the tree; children read it from
  // context for guards, and the header reads it for the account menu.
  beforeLoad: async () => {
    const session = await getSessionFn()
    return { session }
  },
  loader: () => getThemeCookie(),
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'ITI Graduation — Class of 2026',
      },
      {
        name: 'description',
        content:
          'The countdown to the ITI Class of 2026 graduation — graduates, memories, and one unforgettable night.',
      },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      },
      {
        rel: 'icon',
        href: '/favicon.ico',
      },
    ],
  }),
  shellComponent: RootDocument,
  component: RootLayout,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  const theme = Route.useLoaderData()
  return (
    <html lang="en" className={theme === 'dark' ? 'dark' : undefined} suppressHydrationWarning>
      <head>
        {theme === 'system' ? (
          <script dangerouslySetInnerHTML={{ __html: systemThemeScript }} />
        ) : null}
        <HeadContent />
      </head>
      <body>
        {children}
        <TanStackDevtools
          config={{
            position: 'bottom-right',
          }}
          plugins={[
            {
              name: 'Tanstack Router',
              render: <TanStackRouterDevtoolsPanel />,
            },
          ]}
        />
        <Scripts />
      </body>
    </html>
  )
}

function RootLayout() {
  const theme = Route.useLoaderData()
  const { session } = Route.useRouteContext()
  const pathname = useLocation({ select: (location) => location.pathname })

  // skip the enter animation on the very first paint so SSR content is never hidden
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  return (
    <ThemeProvider initial={theme}>
      <SiteHeader session={session} />
      <motion.main
        key={pathname}
        initial={mounted ? { opacity: 0, y: 12 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="min-h-screen"
      >
        <Outlet />
      </motion.main>
      <SiteFooter />
      <Toaster position="bottom-center" />
    </ThemeProvider>
  )
}
