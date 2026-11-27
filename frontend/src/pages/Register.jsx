import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { useAuth, validatePassword } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const requirementLabels = {
  length: 'At least 8 characters',
  uppercase: 'One uppercase letter',
  lowercase: 'One lowercase letter',
  number: 'One number',
  special: 'One special character',
}

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { register } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const validation = validatePassword(form.password)

  const update = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
    setError('')
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!form.name.trim()) return setError('Please enter your full name.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setError('Please enter a valid email address.')
    if (!validation.valid) return setError('Please meet all password requirements.')
    if (form.password !== form.confirm) return setError('Passwords do not match.')

    setSubmitting(true)
    try {
      await register(form)
      showToast('Your ESTATIQ account has been created.')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-page auth-page--register">
      <div className="auth-form-side">
        <div className="auth-form-wrap">
          <span className="eyebrow">Join ESTATIQ</span>
          <h1>Create your account</h1>
          <p className="auth-form-side__intro">
            Save the spaces you love and keep your property search in one refined place.
          </p>

          <form onSubmit={submit} noValidate>
            <label className="form-field">
              <span>Full name</span>
              <div className="form-field__input"><UserRound size={17} /><input type="text" value={form.name} onChange={update('name')} placeholder="Your full name" autoComplete="name" /></div>
            </label>
            <label className="form-field">
              <span>Email address</span>
              <div className="form-field__input"><Mail size={17} /><input type="email" value={form.email} onChange={update('email')} placeholder="you@example.com" autoComplete="email" /></div>
            </label>
            <label className="form-field">
              <span>Password</span>
              <div className="form-field__input">
                <LockKeyhole size={17} />
                <input type={showPassword ? 'text' : 'password'} value={form.password} onChange={update('password')} placeholder="Create a password" autoComplete="new-password" />
                <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>
            <ul className="password-checks">
              {Object.entries(requirementLabels).map(([key, label]) => (
                <li key={key} className={validation.checks[key] ? 'is-met' : ''}>
                  <Check size={13} /> {label}
                </li>
              ))}
            </ul>
            <label className="form-field">
              <span>Confirm password</span>
              <div className="form-field__input"><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} value={form.confirm} onChange={update('confirm')} placeholder="Repeat your password" autoComplete="new-password" /></div>
            </label>
            {error && <p className="form-alert" role="alert">{error}</p>}
            <button type="submit" className="btn btn--gold btn--block" disabled={submitting}>
              {submitting ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
          <p className="auth-note">
            Demo accounts are salted and hashed locally with the Web Crypto API. Production
            authentication is implemented in Phase 4 with bcrypt and JWT.
          </p>
        </div>
      </div>
      <div className="auth-visual">
        <img
          src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=85"
          alt="Refined luxury interior"
        />
        <div className="auth-visual__content">
          <span>ESTATIQ</span>
          <h2>Discovery, made personal.</h2>
          <p>Find Your Space. Experience the Extraordinary.</p>
        </div>
      </div>
    </div>
  )
}
