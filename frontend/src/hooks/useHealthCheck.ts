import { useCallback, useEffect, useState } from 'react'
import { fetchApiConnectionStatus } from '../services/api'
import type { ApiConnectionStatus } from '../types/health'

export interface UseHealthCheckResult {
  data: ApiConnectionStatus | null
  error: string | null
  isLoading: boolean
  refresh: () => void
}

export function useHealthCheck(): UseHealthCheckResult {
  const [data, setData] = useState<ApiConnectionStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [requestState, setRequestState] = useState<{
    trigger: number
    forceRefresh: boolean
  }>({ trigger: 0, forceRefresh: false })

  const refresh = useCallback(() => {
    setIsLoading(true)
    setError(null)
    setRequestState((prev) => ({
      trigger: prev.trigger + 1,
      forceRefresh: true,
    }))
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    fetchApiConnectionStatus({
      refresh: requestState.forceRefresh,
      signal: controller.signal,
    })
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
          err instanceof Error
            ? err.message
            : 'Unable to reach the Humanly AI backend API.',
        )
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      })

    return () => controller.abort()
  }, [requestState])

  return { data, error, isLoading, refresh }
}
