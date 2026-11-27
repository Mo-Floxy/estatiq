import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, Mail, MapPin, Phone } from 'lucide-react'
import { agents } from '../data/seed'
import { useToast } from '../context/ToastContext'

export default function Contact() {
  const [params] = useSearchParams()
  const agent = agents.find((item) => item.id === params.get('agent'))
  const [form, setForm] = useState({ name: '', email: '', subject: agent ? `Inquiry for ${agent.name}` : '', message: '' })
  const [error, setError] = useState('')
  const { showToast } = useToast()

  const submit = (event) => {
    event.preventDefault()
    if (!form.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) || !form.message.trim()) {
      return setError('Please complete your name, a valid email and a message.')
    }
    const inquiry = {
      id: `inq-${Date.now()}`,
      ...form,
      agentId: agent?.id || null,
      status: 'pending',
      createdAt: new Date().toISOString(),
    }
    try {
      const existing = JSON.parse(window.localStorage.getItem('estatiq:demo-inquiries') || '[]')
      window.localStorage.setItem('estatiq:demo-inquiries', JSON.stringify([...existing, inquiry]))
    } catch {
      window.localStorage.setItem('estatiq:demo-inquiries', JSON.stringify([inquiry]))
    }
    setError('')
    setForm({ name: '', email: '', subject: '', message: '' })
    showToast('Your message has been saved locally. API submission connects in Phase 4.')
  }

  return (
    <div className="contact-page">
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow eyebrow--light">Get in Touch</span>
          <h1>{agent ? `Contact ${agent.name}` : 'Let’s Start a Conversation.'}</h1>
          <p>Share what you are looking for and our team will help you find the right direction.</p>
        </div>
      </section>
      <div className="container container--padded contact-layout">
        <form className="contact-form card-surface" onSubmit={submit} noValidate>
          <div className="form-grid">
            <label className="form-field"><span>Your name</span><input type="text" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
            <label className="form-field"><span>Email address</span><input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
            <label className="form-field form-field--full"><span>Subject</span><input type="text" value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} /></label>
            <label className="form-field form-field--full"><span>Message</span><textarea rows="6" value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} placeholder="Tell us how we can help..." /></label>
          </div>
          {error && <p className="form-alert" role="alert">{error}</p>}
          <button type="submit" className="btn btn--gold">Send Message <Check size={16} /></button>
        </form>
        <aside className="contact-aside card-surface">
          <h2>ESTATIQ Office</h2>
          <p><MapPin size={16} /> 14 Adeola Odeku Street, Victoria Island, Lagos</p>
          <p><Phone size={16} /> +234 801 234 5678</p>
          <p><Mail size={16} /> hello@estatiq.example</p>
          {agent && (
            <div className="contact-aside__agent">
              <span className="eyebrow">Your Advisor</span>
              <strong>{agent.name}</strong>
              <p>{agent.role} · {agent.experience} years experience</p>
              <a href={`mailto:${agent.email}`}>{agent.email}</a>
            </div>
          )}
          <p className="contact-aside__note">Demo listings are not verified real-world properties.</p>
        </aside>
      </div>
    </div>
  )
}
