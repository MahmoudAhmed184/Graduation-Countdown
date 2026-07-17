import { createContext, useCallback, useContext, useEffect, useState } from 'react'

export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

interface ThemeContextValue {
  preference: ThemePreference
  resolved: ResolvedTheme
  setTheme: (preference: ThemePreference) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function systemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyToDom(resolved: ResolvedTheme) {
  document.documentElement.classList.toggle('dark', resolved === 'dark')
}

export function ThemeProvider({
  initial,
  children,
}: {
  initial: ThemePreference
  children: React.ReactNode
}) {
  const [preference, setPreference] = useState<ThemePreference>(initial)
  const [resolved, setResolved] = useState<ResolvedTheme>(initial === 'dark' ? 'dark' : 'light')

  // sync with what the SSR class / inline system script actually painted
  useEffect(() => {
    setResolved(document.documentElement.classList.contains('dark') ? 'dark' : 'light')
  }, [])

  // follow OS changes while in system mode
  useEffect(() => {
    if (preference !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => {
      const next = mq.matches ? 'dark' : 'light'
      applyToDom(next)
      setResolved(next)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [preference])

  const setTheme = useCallback((next: ThemePreference) => {
    setPreference(next)
    document.cookie = `theme=${next};path=/;max-age=31536000;samesite=lax`
    const nextResolved = next === 'system' ? systemTheme() : next
    applyToDom(nextResolved)
    setResolved(nextResolved)
  }, [])

  return (
    <ThemeContext.Provider value={{ preference, resolved, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
