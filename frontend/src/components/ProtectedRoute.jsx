import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user, checkingSession } = useAuth()
  const location = useLocation()

  if (checkingSession) {
    return (
      <div className="route-loading">
        <span className="route-loading__spinner" />
        <p>Checking your session…</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/dashboard" replace state={{ error: 'You do not have access to that area.' }} />
  }

  return children
}
