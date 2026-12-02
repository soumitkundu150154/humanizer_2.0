import { useCallback, useEffect, useState } from 'react'
import { fetchHealthStatus } from '../services/api'
import type { HealthStatus } from '../types/health'

interface UseHealthCheckResult {
  data: HealthStatus | null
  error: string | null
  isLoading: boolean
  refresh: () => void
}

export function useHealthCheck(): UseHealthCheckResult {
  const [data, setData] = useState<HealthStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [trigger, setTrigger] = useState<number>(0)

  const refresh = useCallback(() => {
    setIsLoading(true)
    setError(null)
    setTrigger((prev) => prev + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    fetchHealthStatus(controller.signal)
      .then((result) => {
        setData(result)
        setError(null)
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return
        }
        setData(null)
        setError(
          err instanceof Error ? err.message : 'Unable to reach backend API',
        )
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [trigger])

  return { data, error, isLoading, refresh }
}
