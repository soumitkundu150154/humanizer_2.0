import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ApiClientError,
  compareMeaning,
  humanizeText,
  shortenText,
} from '../services/api'
import type {
  WorkflowPipelineState,
  WorkflowRequest,
  WorkflowStepKey,
  WorkflowStepState,
  WorkflowStepStatus,
} from '../types/humanizer'

function buildInitialSteps(): WorkflowStepState[] {
  return [
    {
      key: 'compress',
      stepNumber: 1,
      title: 'Compress Paragraph',
      description: 'Shortening the draft while keeping core ideas intact.',
      status: 'pending',
    },
    {
      key: 'compare_initial',
      stepNumber: 2,
      title: 'Compare vs. Original',
      description:
        'Checking meaning preservation between original and compressed text.',
      status: 'pending',
    },
    {
      key: 'humanize',
      stepNumber: 3,
      title: 'Re-humanize Compressed Text',
      description:
        'Polishing flow, vocabulary, and natural tone on the compressed draft.',
      status: 'pending',
    },
    {
      key: 'compare_final',
      stepNumber: 4,
      title: 'Compare vs. Compressed',
      description:
        'Verifying that re-humanized output matches the Step 1 compressed text.',
      status: 'pending',
    },
  ]
}

function withStepStatus(
  steps: WorkflowStepState[],
  targetKey: WorkflowStepKey,
  status: WorkflowStepStatus,
  errorMessage?: string | null,
): WorkflowStepState[] {
  return steps.map((step) =>
    step.key === targetKey
      ? {
          ...step,
          status,
          errorMessage: errorMessage ?? null,
        }
      : step,
  )
}

export interface UseWorkflowPipelineResult {
  pipeline: WorkflowPipelineState | null
  error: ApiClientError | null
  announcement: string
  run: (request: WorkflowRequest) => Promise<void>
  reset: () => void
  clearError: () => void
}

export function useWorkflowPipeline(): UseWorkflowPipelineResult {
  const [pipeline, setPipeline] = useState<WorkflowPipelineState | null>(null)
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
    setPipeline(null)
    setError(null)
    setAnnouncement('Workflow pipeline cleared.')
  }, [])

  const run = useCallback(async (request: WorkflowRequest): Promise<void> => {
    if (inFlightRef.current) {
      return
    }

    abortControllerRef.current?.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller
    inFlightRef.current = true

    setError(null)
    setPipeline({
      originalText: request.text,
      style: request.style,
      shortenLevel: request.shorten_level,
      intensity: request.intensity,
      steps: withStepStatus(buildInitialSteps(), 'compress', 'running'),
      compressedResult: null,
      initialComparison: null,
      humanizedResult: null,
      finalComparison: null,
      isRunning: true,
      isComplete: false,
    })
    setAnnouncement('Step 1 of 4 started: compressing your paragraph.')

    let currentStep: WorkflowStepKey = 'compress'

    try {
      // Step 1: Compress / Shorten
      const compressed = await shortenText(
        {
          text: request.text,
          style: request.style,
          shorten_level: request.shorten_level,
          preserve_meaning: request.preserve_meaning,
          preserve_citations: request.preserve_citations,
          compare_meaning: false,
        },
        controller.signal,
      )

      currentStep = 'compare_initial'
      setPipeline((prev) =>
        prev
          ? {
              ...prev,
              compressedResult: compressed,
              steps: withStepStatus(
                withStepStatus(prev.steps, 'compress', 'completed'),
                'compare_initial',
                'running',
              ),
            }
          : prev,
      )
      setAnnouncement(
        'Step 1 complete. Step 2 of 4 started: comparing compressed text with original.',
      )

      // Step 2: Compare Original vs. Compressed
      const initialComparison = await compareMeaning(
        {
          text_a: request.text,
          text_b: compressed.rewritten_text,
          preserve_citations: request.preserve_citations,
        },
        controller.signal,
      )

      currentStep = 'humanize'
      setPipeline((prev) =>
        prev
          ? {
              ...prev,
              initialComparison,
              steps: withStepStatus(
                withStepStatus(prev.steps, 'compare_initial', 'completed'),
                'humanize',
                'running',
              ),
            }
          : prev,
      )
      setAnnouncement(
        'Step 2 complete. Step 3 of 4 started: re-humanizing the compressed text.',
      )

      // Step 3: Re-humanize the compressed text
      const humanized = await humanizeText(
        {
          text: compressed.rewritten_text,
          style: request.style,
          intensity: request.intensity,
          preserve_meaning: request.preserve_meaning,
          preserve_citations: request.preserve_citations,
          include_analysis: false,
          include_alternatives: false,
          alternative_count: 1,
        },
        controller.signal,
      )

      currentStep = 'compare_final'
      setPipeline((prev) =>
        prev
          ? {
              ...prev,
              humanizedResult: humanized,
              steps: withStepStatus(
                withStepStatus(prev.steps, 'humanize', 'completed'),
                'compare_final',
                'running',
              ),
            }
          : prev,
      )
      setAnnouncement(
        'Step 3 complete. Step 4 of 4 started: comparing re-humanized output with compressed text.',
      )

      // Step 4: Compare Step 1 Compressed vs. Step 3 Re-humanized
      const finalComparison = await compareMeaning(
        {
          text_a: compressed.rewritten_text,
          text_b: humanized.rewritten_text,
          preserve_citations: request.preserve_citations,
        },
        controller.signal,
      )

      setPipeline((prev) =>
        prev
          ? {
              ...prev,
              finalComparison,
              steps: withStepStatus(prev.steps, 'compare_final', 'completed'),
              isRunning: false,
              isComplete: true,
            }
          : prev,
      )
      setAnnouncement('All 4 workflow steps completed successfully.')
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return
      }
      const apiError =
        err instanceof ApiClientError
          ? err
          : new ApiClientError({
              message:
                'An unexpected error occurred while running the workflow step.',
              code: 'workflow_step_error',
            })

      setError(apiError)
      setPipeline((prev) =>
        prev
          ? {
              ...prev,
              steps: withStepStatus(
                prev.steps,
                currentStep,
                'failed',
                apiError.message,
              ),
              isRunning: false,
              isComplete: false,
            }
          : prev,
      )
      setAnnouncement(`Workflow stopped at ${currentStep}: ${apiError.message}`)
    } finally {
      if (abortControllerRef.current === controller) {
        inFlightRef.current = false
      }
    }
  }, [])

  return {
    pipeline,
    error,
    announcement,
    run,
    reset,
    clearError,
  }
}
