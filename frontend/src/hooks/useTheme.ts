import { useCallback, useEffect, useState } from 'react'

export type ThemeMode = 'light' | 'dark'

export function useTheme(initialTheme: ThemeMode = 'light') {
  const [theme, setTheme] = useState<ThemeMode>(initialTheme)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }, [])

  return { theme, toggleTheme }
}
