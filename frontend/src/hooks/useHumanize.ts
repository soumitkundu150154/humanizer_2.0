import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiClientError, humanizeText, shortenText } from '../services/api'
import type {
  HumanizeIntensity,
  HumanizeRequest,
  HumanizeResponse,
  ShortenRequest,
} from '../types/humanizer'

interface UseHumanizeResult {
  result: HumanizeResponse | null
  lastIntensity: HumanizeIntensity | null
  isLoading: boolean
  error: ApiClientError | null
  announcement: string
  submit: (request: HumanizeRequest) => Promise<HumanizeResponse | null>
  submitShorten: (request: ShortenRequest) => Promise<HumanizeResponse | null>
  reset: () => void
  clearError: () => void
}

export function useHumanize(): UseHumanizeResult {
  const [result, setResult] = useState<HumanizeResponse | null>(null)
  const [lastIntensity, setLastIntensity] = useState<HumanizeIntensity | null>(
    null,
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
    setLastIntensity(null)
    setError(null)
    setAnnouncement('Workspace cleared.')
  }, [])

  const submit = useCallback(
    async (request: HumanizeRequest): Promise<HumanizeResponse | null> => {
      if (inFlightRef.current) {
        return null
      }

      abortControllerRef.current?.abort()
      const controller = new AbortController()
      abortControllerRef.current = controller
      inFlightRef.current = true

      setIsLoading(true)
      setError(null)

      if (request.include_analysis && request.include_alternatives) {
        setAnnouncement(
          'Analyzing your draft, rewriting text, evaluating quality, and generating alternatives.',
        )
      } else if (request.include_analysis) {
        setAnnouncement(
          'Analyzing your draft, rewriting text, and evaluating quality.',
        )
      } else if (request.include_alternatives) {
        setAnnouncement('Rewriting text and generating alternative versions.')
      } else {
        setAnnouncement('Refining your writing.')
      }

      try {
        const response = await humanizeText(request, controller.signal)
        setResult(response)
        setLastIntensity(request.intensity)
        setAnnouncement(
          `Writing refined successfully. Rewritten word count: ${response.word_count.rewritten}.`,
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
                message: 'An unexpected error occurred while refining your text.',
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

  const submitShorten = useCallback(
    async (request: ShortenRequest): Promise<HumanizeResponse | null> => {
      if (inFlightRef.current) {
        return null
      }

      abortControllerRef.current?.abort()
      const controller = new AbortController()
      abortControllerRef.current = controller
      inFlightRef.current = true

      setIsLoading(true)
      setError(null)
      setAnnouncement(
        request.compare_meaning
          ? 'Shortening text with AI and verifying meaning equivalence.'
          : 'Shortening text with AI.',
      )

      try {
        const shortened = await shortenText(request, controller.signal)
        const normalized: HumanizeResponse = {
          success: shortened.success,
          original_text: shortened.original_text,
          rewritten_text: shortened.rewritten_text,
          style: shortened.style,
          word_count: shortened.word_count,
          changes_summary: shortened.changes_summary,
          preservation_report: shortened.preservation_report,
          shorten_level: shortened.shorten_level,
          length_change_percent: shortened.length_change_percent,
          meaning_match: shortened.meaning_match,
        }
        setResult(normalized)
        setLastIntensity(null)
        setAnnouncement(
          `Text shortened (${shortened.length_change_percent}% length change). Rewritten word count: ${shortened.word_count.rewritten}.`,
        )
        return normalized
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return null
        }
        const apiError =
          err instanceof ApiClientError
            ? err
            : new ApiClientError({
                message: 'An unexpected error occurred while shortening your text.',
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
    lastIntensity,
    isLoading,
    error,
    announcement,
    submit,
    submitShorten,
    reset,
    clearError,
  }
}
