import type { ApiConnectionStatus, HealthStatus } from '../types/health'
import type {
  ApiErrorEnvelope,
  HumanizeRequest,
  HumanizeResponse,
  MeaningMatchRequest,
  MeaningMatchResponse,
  ShortenRequest,
  ShortenResponse,
  ValidationFieldError,
} from '../types/humanizer'

const RAW_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1'

/**
 * Normalize VITE_API_BASE_URL so root URLs, `/docs` URLs, and `/api/v1` URLs
 * all resolve cleanly to the `/api/v1` base endpoint.
 */
export function getApiBaseUrl(): string {
  const cleaned = RAW_API_BASE_URL.trim()
    .replace(/\/+$/, '')
    .replace(/\/(?:docs|redoc|openapi\.json)$/i, '')
    .replace(/\/+$/, '')
  return cleaned.endsWith('/api/v1') ? cleaned : `${cleaned}/api/v1`
}

export class ApiClientError extends Error {
  readonly statusCode: number | null
  readonly code: string
  readonly isNetworkError: boolean
  readonly details: string[]

  constructor(options: {
    message: string
    statusCode?: number | null
    code?: string
    isNetworkError?: boolean
    details?: string[]
  }) {
    super(options.message)
    this.name = 'ApiClientError'
    this.statusCode = options.statusCode ?? null
    this.code = options.code ?? 'api_error'
    this.isNetworkError = options.isNetworkError ?? false
    this.details = options.details ?? []
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function extractValidationDetails(rawDetails: unknown): string[] {
  if (!Array.isArray(rawDetails)) {
    return []
  }
  return rawDetails
    .map((item) => {
      if (!isRecord(item)) {
        return null
      }
      const typed = item as ValidationFieldError
      if (typeof typed.message === 'string' && typed.message.trim()) {
        return typed.field
          ? `${typed.field.replace(/^body\./, '')}: ${typed.message}`
          : typed.message
      }
      return null
    })
    .filter((item): item is string => item !== null)
}

function getFriendlyStatusMessage(
  statusCode: number,
  backendMessage?: string,
): string {
  switch (statusCode) {
    case 400:
      return (
        backendMessage ||
        'Your request could not be processed. Please check your input and try again.'
      )
    case 404:
      return 'This feature endpoint was not found on the connected backend server (HTTP 404). Make sure your backend is updated/redeployed with the latest API routes, or point VITE_API_BASE_URL to your running local backend.'
    case 422:
      return (
        backendMessage ||
        'Some input values failed validation. Please review your text and options.'
      )
    case 429:
      return 'Too many requests right now. Please wait a moment before trying again.'
    case 502:
      return 'The writing service returned an unexpected response. Please try again.'
    case 503:
      return (
        backendMessage ||
        'The AI writing engine is temporarily unavailable or not configured on the server.'
      )
    case 504:
      return 'The request took too long to complete. Try shortening your text or disabling optional stages.'
    default:
      return 'An unexpected server error occurred. Please try again.'
  }
}

async function parseErrorResponse(response: Response): Promise<ApiClientError> {
  let payload: unknown = null
  try {
    payload = await response.json()
  } catch {
    return new ApiClientError({
      message: getFriendlyStatusMessage(response.status),
      statusCode: response.status,
      code: `http_${response.status}`,
    })
  }

  if (isRecord(payload) && isRecord(payload.error)) {
    const envelope = payload as unknown as ApiErrorEnvelope
    const rawMessage =
      typeof envelope.error.message === 'string'
        ? envelope.error.message
        : undefined
    const details = extractValidationDetails(envelope.error.details)
    return new ApiClientError({
      message: getFriendlyStatusMessage(response.status, rawMessage),
      statusCode: response.status,
      code:
        typeof envelope.error.code === 'string'
          ? envelope.error.code
          : `http_${response.status}`,
      details,
    })
  }

  if (isRecord(payload) && typeof payload.detail === 'string') {
    return new ApiClientError({
      message: getFriendlyStatusMessage(response.status, payload.detail),
      statusCode: response.status,
      code: `http_${response.status}`,
    })
  }

  return new ApiClientError({
    message: getFriendlyStatusMessage(response.status),
    statusCode: response.status,
    code: `http_${response.status}`,
  })
}

function isValidHumanizeResponse(value: unknown): value is HumanizeResponse {
  if (!isRecord(value)) {
    return false
  }
  return (
    typeof value.success === 'boolean' &&
    typeof value.original_text === 'string' &&
    typeof value.rewritten_text === 'string' &&
    typeof value.style === 'string' &&
    isRecord(value.word_count) &&
    typeof value.word_count.original === 'number' &&
    typeof value.word_count.rewritten === 'number'
  )
}

export async function fetchHealthStatus(
  signal?: AbortSignal,
): Promise<HealthStatus> {
  let response: Response
  try {
    response = await fetch(`${getApiBaseUrl()}/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    })
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err
    }
    throw new ApiClientError({
      message: 'Unable to reach the Humanly AI backend server.',
      isNetworkError: true,
      code: 'network_error',
    })
  }

  if (!response.ok) {
    throw await parseErrorResponse(response)
  }

  const data: unknown = await response.json()
  if (
    !isRecord(data) ||
    typeof data.status !== 'string' ||
    typeof data.application !== 'string'
  ) {
    throw new ApiClientError({
      message: 'Received an unexpected health check format from the server.',
      code: 'invalid_response',
    })
  }

  return {
    status: data.status,
    application: data.application,
  }
}

function isValidApiConnectionStatus(
  value: unknown,
): value is ApiConnectionStatus {
  if (!isRecord(value)) {
    return false
  }
  return (
    typeof value.backend_status === 'string' &&
    typeof value.application === 'string' &&
    typeof value.api_configured === 'boolean' &&
    typeof value.api_connected === 'boolean' &&
    typeof value.provider === 'string' &&
    typeof value.model === 'string' &&
    typeof value.checked_at === 'string'
  )
}

export async function fetchApiConnectionStatus(options?: {
  refresh?: boolean
  signal?: AbortSignal
}): Promise<ApiConnectionStatus> {
  const refreshFlag = options?.refresh ? 'true' : 'false'
  let response: Response
  try {
    response = await fetch(
      `${getApiBaseUrl()}/health/api-status?refresh=${refreshFlag}`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: options?.signal,
      },
    )
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err
    }
    throw new ApiClientError({
      message:
        'Cannot reach the Humanly AI backend server. Check that FastAPI is running on the configured URL.',
      isNetworkError: true,
      code: 'network_error',
    })
  }

  if (!response.ok) {
    throw await parseErrorResponse(response)
  }

  const data: unknown = await response.json()
  if (!isValidApiConnectionStatus(data)) {
    throw new ApiClientError({
      message: 'Received an unexpected API status format from the server.',
      code: 'invalid_response',
    })
  }

  return data
}

export async function humanizeText(
  request: HumanizeRequest,
  signal?: AbortSignal,
): Promise<HumanizeResponse> {
  let response: Response
  try {
    response = await fetch(`${getApiBaseUrl()}/humanize`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
      signal,
    })
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err
    }
    throw new ApiClientError({
      message:
        'Cannot connect to the Humanly AI backend. Check that the server is running and reachable.',
      isNetworkError: true,
      code: 'network_error',
    })
  }

  if (!response.ok) {
    throw await parseErrorResponse(response)
  }

  let data: unknown
  try {
    data = await response.json()
  } catch {
    throw new ApiClientError({
      message: 'Received malformed JSON from the server.',
      statusCode: response.status,
      code: 'invalid_json',
    })
  }

  if (!isValidHumanizeResponse(data)) {
    throw new ApiClientError({
      message: 'The server returned an unexpected response structure.',
      statusCode: response.status,
      code: 'invalid_response',
    })
  }

  return data
}

function isValidMeaningMatchResponse(
  value: unknown,
): value is MeaningMatchResponse {
  if (!isRecord(value)) {
    return false
  }
  return (
    typeof value.success === 'boolean' &&
    typeof value.text_a === 'string' &&
    typeof value.text_b === 'string' &&
    typeof value.verdict === 'string' &&
    typeof value.verdict_label === 'string' &&
    typeof value.is_same_meaning === 'boolean' &&
    typeof value.is_shorter === 'boolean' &&
    typeof value.meaning_similarity_score === 'number' &&
    typeof value.verdict_summary === 'string'
  )
}

function isValidShortenResponse(value: unknown): value is ShortenResponse {
  if (!isRecord(value)) {
    return false
  }
  return (
    isValidHumanizeResponse(value) &&
    typeof value.shorten_level === 'string' &&
    typeof value.length_change_percent === 'number'
  )
}

export async function compareMeaning(
  request: MeaningMatchRequest,
  signal?: AbortSignal,
): Promise<MeaningMatchResponse> {
  let response: Response
  try {
    response = await fetch(`${getApiBaseUrl()}/meaning-match`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
      signal,
    })
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err
    }
    throw new ApiClientError({
      message:
        'Cannot connect to the Humanly AI backend. Check that the server is running and reachable.',
      isNetworkError: true,
      code: 'network_error',
    })
  }

  if (!response.ok) {
    throw await parseErrorResponse(response)
  }

  let data: unknown
  try {
    data = await response.json()
  } catch {
    throw new ApiClientError({
      message: 'Received malformed JSON from the server.',
      statusCode: response.status,
      code: 'invalid_json',
    })
  }

  if (!isValidMeaningMatchResponse(data)) {
    throw new ApiClientError({
      message: 'The server returned an unexpected meaning comparison format.',
      statusCode: response.status,
      code: 'invalid_response',
    })
  }

  return data
}

export async function shortenText(
  request: ShortenRequest,
  signal?: AbortSignal,
): Promise<ShortenResponse> {
  let response: Response
  try {
    response = await fetch(`${getApiBaseUrl()}/shorten`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
      signal,
    })
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err
    }
    throw new ApiClientError({
      message:
        'Cannot connect to the Humanly AI backend. Check that the server is running and reachable.',
      isNetworkError: true,
      code: 'network_error',
    })
  }

  if (!response.ok) {
    throw await parseErrorResponse(response)
  }

  let data: unknown
  try {
    data = await response.json()
  } catch {
    throw new ApiClientError({
      message: 'Received malformed JSON from the server.',
      statusCode: response.status,
      code: 'invalid_json',
    })
  }

  if (!isValidShortenResponse(data)) {
    throw new ApiClientError({
      message: 'The server returned an unexpected shorten response structure.',
      statusCode: response.status,
      code: 'invalid_response',
    })
  }

  return data
}
