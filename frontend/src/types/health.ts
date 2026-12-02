export interface HealthStatus {
  status: string
  application: string
}

export interface ApiConnectionStatus {
  backend_status: string
  application: string
  api_configured: boolean
  api_connected: boolean
  provider: string
  model: string
  error_code: string | null
  error_message: string | null
  checked_at: string
}
