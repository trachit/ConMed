import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import { useApp } from './context/useApp'
import { MainLayout } from './components/layout/MainLayout'
import { Onboarding } from './pages/Onboarding/Onboarding'
import { Dashboard } from './pages/Dashboard'
import { SymptomAssessment } from './pages/features/SymptomAssessment'
import { TreatmentExplanation } from './pages/features/TreatmentExplanation'
import { JargonExplanation } from './pages/features/JargonExplanation'
import { ConditionAssistant } from './pages/features/ConditionAssistant'
import { History } from './pages/History'
import { ProfilePage } from './pages/Profile'

function AppRoutes() {
  const { profile } = useApp()
  return <Routes>
    <Route path="/onboarding" element={profile?.onboardingCompleted ? <Navigate to="/dashboard" replace /> : <Onboarding />} />
    <Route element={profile?.onboardingCompleted ? <MainLayout /> : <Navigate to="/onboarding" replace />}>
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/features/condet" element={<SymptomAssessment />} />
      <Route path="/features/conex" element={<TreatmentExplanation />} />
      <Route path="/features/conjarg" element={<JargonExplanation />} />
      <Route path="/features/conask" element={<ConditionAssistant />} />
      <Route path="/history" element={<History />} />
      <Route path="/profile" element={<ProfilePage />} />
    </Route>
    <Route path="*" element={<Navigate to={profile?.onboardingCompleted ? '/dashboard' : '/onboarding'} replace />} />
  </Routes>
}

export default function AppRouter() {
  return <AppProvider><BrowserRouter><AppRoutes /></BrowserRouter></AppProvider>
}
