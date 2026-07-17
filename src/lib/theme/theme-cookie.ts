import { createServerFn } from '@tanstack/react-start'
import { getCookie } from '@tanstack/react-start/server'

import type { ThemePreference } from './ThemeProvider.tsx'

export const getThemeCookie = createServerFn().handler((): ThemePreference => {
  const value = getCookie('theme')
  return value === 'light' || value === 'dark' ? value : 'system'
})
