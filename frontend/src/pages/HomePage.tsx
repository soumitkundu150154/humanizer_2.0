import { CheckCircle2, RefreshCw, ServerOff } from 'lucide-react'
import { useHealthCheck } from '../hooks/useHealthCheck'
import { getApiBaseUrl } from '../services/api'
import { joinClasses } from '../utils/cn'

export function HomePage() {
  const { data, error, isLoading, refresh } = useHealthCheck()

  return (
    <section className="flex flex-1 flex-col items-center justify-center text-center">
      <div className="max-w-2xl space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
          Project Foundation Initialized
        </div>

        <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Humanly AI
        </h1>

        <p className="text-lg text-slate-300">
          Write naturally. Sound like yourself.
        </p>

        <div className="mx-auto mt-8 max-w-md rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-left shadow-lg">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-200">
              Backend Health Check
            </h2>
            <button
              type="button"
              onClick={refresh}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={joinClasses('h-3.5 w-3.5', isLoading && 'animate-spin')}
              />
              Refresh
            </button>
          </div>

          <p className="mt-1 text-xs text-slate-400">
            Endpoint: <code className="text-slate-300">{getApiBaseUrl()}/api/v1/health</code>
          </p>

          <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            {isLoading ? (
              <span className="text-sm text-slate-400">
                Checking backend connection...
              </span>
            ) : data ? (
              <>
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                <div className="text-sm">
                  <p className="font-medium text-emerald-300">
                    {data.application} · {data.status}
                  </p>
                  <p className="text-xs text-slate-400">
                    FastAPI service is reachable.
                  </p>
                </div>
              </>
            ) : (
              <>
                <ServerOff className="h-5 w-5 shrink-0 text-amber-400" />
                <div className="text-sm">
                  <p className="font-medium text-amber-300">
                    Backend unreachable
                  </p>
                  <p className="text-xs text-slate-400">
                    {error ?? 'Start the FastAPI server to verify connection.'}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
