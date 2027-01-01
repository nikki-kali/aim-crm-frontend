import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { AuthProvider, useAuth } from './hooks/useAuth'
import { ToastProvider } from './components/Toast'
import PWAUpdatePrompt from './components/PWAUpdatePrompt'
import PasskeyPrompt from './components/PasskeyPrompt'
import { ThemeProvider } from './context/ThemeContext'
import { TourProvider } from './context/TourContext'
import Layout from './components/Layout'
import PageTransition from './components/PageTransition'
import TourOverlay from './components/TourOverlay'
import Login from './pages/Login'
import SetPassword from './pages/SetPassword'
import InstallApp from './pages/InstallApp'
import Dashboard from './pages/Dashboard'
import Leads from './pages/Leads'
import Clients from './pages/Clients'
import Clinics from './pages/Clinics'
import Cases from './pages/Cases'
import Pipeline from './pages/Pipeline'
import Reports from './pages/Reports'
import ProgressStatus from './pages/ProgressStatus'
import Automations from './pages/Automations'
import WorkflowCanvas from './pages/WorkflowCanvas'
import Users from './pages/Users'
import RepDetail from './pages/RepDetail'
import Help from './pages/Help'
import CasePickupSchedule from './pages/CasePickupSchedule'
import SchedulerDashboard from './pages/scheduler/Dashboard'
import SchedulerCalendar from './pages/scheduler/Calendar'
import SchedulerAppointments from './pages/scheduler/Appointments'
import SchedulerAvailability from './pages/scheduler/Availability'
import SchedulerIntegrations from './pages/scheduler/Integrations'
import SchedulerAnalytics from './pages/scheduler/Analytics'
import SchedulerWorkflows from './pages/scheduler/Workflows'
import SchedulerOfficeVisits from './pages/scheduler/OfficeVisits'
import SchedulerEventEditor from './pages/scheduler/EventEditor'
import MyTasks from './pages/MyTasks'
import RepApp from './rep/RepApp'
import RepHome from './rep/pages/Home'
import RepLeads from './rep/pages/Leads'
import RepLeadDetail from './rep/pages/LeadDetail'
import RepAddLead from './rep/pages/AddLead'
import RepDoctors from './rep/pages/Doctors'
import RepDoctorDetail from './rep/pages/DoctorDetail'
import RepSales from './rep/pages/Sales'
import RepMore from './rep/pages/More'
import { canOpen, homePathFor } from './leadership/access'

// Only the people who may see the portal ever download it.
const LeadershipApp = lazy(() => import('./leadership/LeadershipApp'))

const Spinner = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="text-center text-gray-400">
      <div className="w-8 h-8 border-2 border-[#06babe] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
      <p className="text-sm">Loading...</p>
    </div>
  </div>
)

// Leadership sees the Leadership Portal (src/leadership), sales reps the sales
// rep app (src/rep), staff the CRM, and admins all three. See leadership/access.js.

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  if (!user) return <Navigate to="/login" replace />
  if (!canOpen(user, 'crm')) return <Navigate to={homePathFor(user)} replace />
  return <Layout><PageTransition>{children}</PageTransition></Layout>
}

function AdminRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'admin') return <Navigate to={homePathFor(user)} replace />
  return <Layout><PageTransition>{children}</PageTransition></Layout>
}

function RepRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  if (!user) return <Navigate to="/login" replace />
  if (!canOpen(user, 'rep')) return <Navigate to={homePathFor(user)} replace />
  return children
}

// Hiding the screens is only a courtesy: the server refuses the figures to
// anyone else. Undefined means the check could not be made (no connection), and
// the portal then says so itself. The Leadership role has nowhere else to go, so
// before the portal opens it also gets the portal's own message.
function LeadershipRoute() {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'staff' || (user.leadership === false && user.role !== 'leadership')) return <Navigate to={homePathFor(user)} replace />
  return <Suspense fallback={<Spinner />}><LeadershipApp /></Suspense>
}

function HomeRedirect() {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  return <Navigate to={homePathFor(user)} replace />
}

// The rep app keeps its own shell mounted while its tabs change, so it sits
// outside the page-transition routes below.
function RepRoutes() {
  return (
    <Routes>
      <Route path="/rep" element={<RepRoute><RepApp /></RepRoute>}>
        <Route index element={<RepHome />} />
        <Route path="leads" element={<RepLeads />} />
        <Route path="leads/new" element={<RepAddLead />} />
        <Route path="leads/:id" element={<RepLeadDetail />} />
        <Route path="doctors" element={<RepDoctors />} />
        <Route path="doctors/:id" element={<RepDoctorDetail />} />
        <Route path="sales" element={<RepSales />} />
        <Route path="more" element={<RepMore />} />
        <Route path="*" element={<Navigate to="/rep" replace />} />
      </Route>
    </Routes>
  )
}

function AnimatedRoutes() {
  const location = useLocation()
  if (location.pathname === '/rep' || location.pathname.startsWith('/rep/')) return <RepRoutes />
  // Its own shell and page animations too.
  if (location.pathname === '/leadership' || location.pathname.startsWith('/leadership/')) return <LeadershipRoute />
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/login"       element={<PageTransition><Login /></PageTransition>} />
        <Route path="/set-password" element={<SetPassword />} />
        <Route path="/install"     element={<PageTransition><InstallApp /></PageTransition>} />
        <Route path="/dashboard"   element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/leads"       element={<ProtectedRoute><Leads /></ProtectedRoute>} />
        <Route path="/clients"     element={<ProtectedRoute><Clients /></ProtectedRoute>} />
        <Route path="/clinics"     element={<ProtectedRoute><Clinics /></ProtectedRoute>} />
        <Route path="/cases"       element={<ProtectedRoute><Cases /></ProtectedRoute>} />
        <Route path="/pipeline"    element={<ProtectedRoute><Pipeline /></ProtectedRoute>} />
        <Route path="/reports"     element={<ProtectedRoute><Reports /></ProtectedRoute>} />
        <Route path="/progress"    element={<ProtectedRoute><ProgressStatus /></ProtectedRoute>} />
        <Route path="/help"        element={<ProtectedRoute><Help /></ProtectedRoute>} />
        <Route path="/automations" element={<AdminRoute><Automations /></AdminRoute>} />
        <Route path="/automations/:id" element={<AdminRoute><WorkflowCanvas /></AdminRoute>} />
        <Route path="/users"       element={<AdminRoute><Users /></AdminRoute>} />
        <Route path="/reps/:id"    element={<AdminRoute><RepDetail /></AdminRoute>} />

        <Route path="/pickup-schedule" element={<ProtectedRoute><CasePickupSchedule /></ProtectedRoute>} />
        <Route path="/tasks"       element={<ProtectedRoute><MyTasks /></ProtectedRoute>} />

        {/* Scheduler — embedded in CRM, restored 2026-09-26 */}
        <Route path="/scheduler"                        element={<ProtectedRoute><SchedulerDashboard /></ProtectedRoute>} />
        <Route path="/scheduler/calendar"               element={<ProtectedRoute><SchedulerCalendar /></ProtectedRoute>} />
        <Route path="/scheduler/appointments"           element={<ProtectedRoute><SchedulerAppointments /></ProtectedRoute>} />
        <Route path="/scheduler/availability"           element={<ProtectedRoute><SchedulerAvailability /></ProtectedRoute>} />
        <Route path="/scheduler/integrations"           element={<ProtectedRoute><SchedulerIntegrations /></ProtectedRoute>} />
        <Route path="/scheduler/analytics"              element={<ProtectedRoute><SchedulerAnalytics /></ProtectedRoute>} />
        <Route path="/scheduler/workflows"              element={<ProtectedRoute><SchedulerWorkflows /></ProtectedRoute>} />
        <Route path="/scheduler/office-visits"           element={<ProtectedRoute><SchedulerOfficeVisits /></ProtectedRoute>} />
        <Route path="/scheduler/event-types/new"        element={<ProtectedRoute><SchedulerEventEditor /></ProtectedRoute>} />
        <Route path="/scheduler/event-types/edit/:id"   element={<ProtectedRoute><SchedulerEventEditor /></ProtectedRoute>} />

        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <TourProvider>
              <AnimatedRoutes />
              <TourOverlay />
              <PasskeyPrompt />
            </TourProvider>
          </BrowserRouter>
          <PWAUpdatePrompt />
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
