import { Outlet } from 'react-router-dom'
import { Navbar } from '../components/Navbar'

export function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <Navbar />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12">
        <Outlet />
      </main>
      <footer className="border-t border-slate-900 py-5 text-center text-xs text-slate-500">
        Humanly AI — Write naturally. Sound like yourself.
      </footer>
    </div>
  )
}
