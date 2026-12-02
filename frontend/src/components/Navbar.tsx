import { Feather } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Navbar() {
  return (
    <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-slate-100 transition-opacity hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
            <Feather className="h-5 w-5" />
          </span>
          <div className="flex flex-col">
            <span className="text-base font-semibold tracking-tight">
              Humanly AI
            </span>
            <span className="text-xs text-slate-400">
              Write naturally. Sound like yourself.
            </span>
          </div>
        </Link>

        <span className="rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-300">
          Milestone 1 · Foundation
        </span>
      </div>
    </header>
  )
}
