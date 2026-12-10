import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiClientError, compareMeaning } from '../services/api'
import type {
  MeaningMatchRequest,
  MeaningMatchResponse,
} from '../types/humanizer'

interface UseMeaningMatchResult {
  result: MeaningMatchResponse | null
  isLoading: boolean
  error: ApiClientError | null
  announcement: string
  compare: (request: MeaningMatchRequest) => Promise<MeaningMatchResponse | null>
  setPreloadedResult: (preloaded: MeaningMatchResponse | null) => void
  reset: () => void
  clearError: () => void
}

export function useMeaningMatch(
  initialResult: MeaningMatchResponse | null = null,
): UseMeaningMatchResult {
  const [result, setResult] = useState<MeaningMatchResponse | null>(
    initialResult,
  )
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [error, setError] = useState<ApiClientError | null>(null)
  const [announcement, setAnnouncement] = useState<string>('')

  const inFlightRef = useRef<boolean>(false)
  const abortControllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [])

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  const reset = useCallback(() => {
    abortControllerRef.current?.abort()
    abortControllerRef.current = null
    inFlightRef.current = false
    setIsLoading(false)
    setResult(null)
    setError(null)
    setAnnouncement('Meaning Matcher cleared.')
  }, [])

  const compare = useCallback(
    async (
      request: MeaningMatchRequest,
    ): Promise<MeaningMatchResponse | null> => {
      if (inFlightRef.current) {
        return null
      }

      abortControllerRef.current?.abort()
      const controller = new AbortController()
      abortControllerRef.current = controller
      inFlightRef.current = true

      setIsLoading(true)
      setError(null)
      setAnnouncement('Comparing semantic meaning and length between both paragraphs.')

      try {
        const response = await compareMeaning(request, controller.signal)
        setResult(response)
        setAnnouncement(
          `Comparison complete: ${response.verdict_label}. Similarity score ${response.meaning_similarity_score} out of 100.`,
        )
        return response
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return null
        }
        const apiError =
          err instanceof ApiClientError
            ? err
            : new ApiClientError({
                message: 'Unexpected error while comparing paragraphs.',
                code: 'unexpected_error',
              })
        setError(apiError)
        setAnnouncement(`Error: ${apiError.message}`)
        return null
      } finally {
        if (abortControllerRef.current === controller) {
          inFlightRef.current = false
          setIsLoading(false)
        }
      }
    },
    [],
  )

  return {
    result,
    isLoading,
    error,
    announcement,
    compare,
    setPreloadedResult: setResult,
    reset,
    clearError,
  }
}
