import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import PublicLayout from './layouts/PublicLayout'
import Home from './pages/Home'
import Properties from './pages/Properties'
import Agents from './pages/Agents'
import About from './pages/About'
import Login from './pages/Login'
import Register from './pages/Register'
import ListProperty from './pages/ListProperty'
import Compare from './pages/Compare'
import Contact from './pages/Contact'
import Legal from './pages/Legal'
import NotFound from './pages/NotFound'
import ProtectedRoute from './components/ProtectedRoute'

// Heavier interactive routes load on demand so the initial homepage stays fast.
const PropertyDetails = lazy(() => import('./pages/PropertyDetails'))
const MapExplorer = lazy(() => import('./pages/MapExplorer'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const Workspace = lazy(() => import('./pages/Workspace'))

function RouteFallback() {
  return (
    <div className="route-loading">
      <span className="route-loading__spinner" />
      <p>Preparing your experience…</p>
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/properties" element={<Properties />} />
          <Route path="/properties/:id" element={<PropertyDetails />} />
          <Route path="/map" element={<MapExplorer />} />
          <Route path="/agents" element={<Agents />} />
          <Route path="/about" element={<About />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/list-property" element={<ListProperty />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/workspace" element={<ProtectedRoute allowedRoles={['admin', 'agent']}><Workspace /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><Workspace /></ProtectedRoute>} />
          <Route path="/privacy" element={<Legal type="privacy" />} />
          <Route path="/terms" element={<Legal type="terms" />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
