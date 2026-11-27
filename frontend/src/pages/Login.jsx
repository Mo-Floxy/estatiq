import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { login, loginAsDemo } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const destination = location.state?.from || '/dashboard'

  const submit = async (event) => {
    event.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Please enter a valid email address.')
    if (!password) return setError('Please enter your password.')

    setError('')
    setSubmitting(true)
    try {
      await login(email, password)
      showToast('Welcome back to ESTATIQ.')
      navigate(destination, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const demoLogin = () => {
    loginAsDemo()
    showToast('You are exploring ESTATIQ in demo mode.')
    navigate(destination, { replace: true })
  }

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <img
          src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=85"
          alt="Luxury residential architecture"
        />
        <div className="auth-visual__content">
          <span>ESTATIQ</span>
          <h2>Your next chapter begins here.</h2>
          <p>Find Your Space. Experience the Extraordinary.</p>
        </div>
      </div>
      <div className="auth-form-side">
        <div className="auth-form-wrap">
          <span className="eyebrow">Welcome Back</span>
          <h1>Sign in to your account</h1>
          <p className="auth-form-side__intro">
            Access saved properties, viewings and your personal discovery dashboard.
          </p>

          <form onSubmit={submit} noValidate>
            <label className="form-field">
              <span>Email address</span>
              <div className="form-field__input"><Mail size={17} /><input type="email" value={email} onChange={(event) => { setEmail(event.target.value); setError('') }} placeholder="you@example.com" autoComplete="email" /></div>
            </label>
            <label className="form-field">
              <span>Password</span>
              <div className="form-field__input">
                <LockKeyhole size={17} />
                <input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => { setPassword(event.target.value); setError('') }} placeholder="Enter your password" autoComplete="current-password" />
                <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>
            {error && <p className="form-alert" role="alert">{error}</p>}
            <button type="submit" className="btn btn--gold btn--block" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <div className="auth-divider"><span>or</span></div>
          <button type="button" className="btn btn--outline-dark btn--block" onClick={demoLogin}>Continue as Demo Explorer</button>

          <p className="auth-switch">
            New to ESTATIQ? <Link to="/register">Create an account</Link>
          </p>
          <p className="auth-note">
            Phase 1 demo authentication stores accounts locally in this browser. JWT authentication
            with the Express API is connected in Phase 4.
          </p>
        </div>
      </div>
    </div>
  )
}
