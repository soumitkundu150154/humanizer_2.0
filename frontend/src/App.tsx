import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MainLayout } from './layouts/MainLayout'
import { MeaningMatcherPage } from './pages/MeaningMatcherPage'
import { WorkspacePage } from './pages/WorkspacePage'

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<WorkspacePage />} />
          <Route path="/meaning-matcher" element={<MeaningMatcherPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
