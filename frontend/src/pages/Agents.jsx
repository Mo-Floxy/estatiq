import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, LoaderCircle } from 'lucide-react'
import AgentCard from '../components/AgentCard'
import EmptyState from '../components/EmptyState'
import { agents as seedAgents } from '../data/seed'
import { api, isNetworkError } from '../services/api'
import { normaliseAgent } from '../utils/normaliseProperty'

function extractAgents(payload) {
  if (Array.isArray(payload)) return payload
  if (payload && typeof payload === 'object') {
    for (const key of ['agents', 'items', 'results', 'data']) {
      if (Array.isArray(payload[key])) return payload[key]
    }
  }
  return []
}

export default function Agents() {
  const [agents, setAgents] = useState([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [usingDemo, setUsingDemo] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)

    api.agents
      .list()
      .then((data) => {
        if (!active) return

        const normalised = extractAgents(data).map(normaliseAgent).filter(Boolean)
        setAgents(normalised)
        setUsingDemo(false)
        setNotice(
          normalised.length
            ? ''
            : 'No advisors are available from the API yet. Please check back soon.',
        )
      })
      .catch((error) => {
        if (!active) return

        if (isNetworkError(error)) {
          setAgents(seedAgents.map(normaliseAgent))
          setUsingDemo(true)
          setNotice('API unavailable — showing development demo advisors.')
        } else {
          setAgents([])
          setUsingDemo(false)
          setNotice(`Advisors could not be loaded: ${error.message || 'Unknown error'}`)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow eyebrow--light">Our People</span>
          <h1>Expert Guidance, Personally Delivered.</h1>
          <p>Meet the advisors behind the ESTATIQ collection — specialists who combine local insight with an international perspective.</p>
        </div>
      </section>
      <section className="section section--ivory">
        <div className="container">
          {notice && <div className="api-notice" role="status">{notice}</div>}

          {loading ? (
            <div className="empty-state" role="status">
              <span className="empty-state__icon"><LoaderCircle size={30} /></span>
              <h3>Loading advisors…</h3>
              <p>Please wait while we retrieve the ESTATIQ team.</p>
            </div>
          ) : agents.length ? (
            <>
              <div className="agent-grid">
                {agents.map((agent) => <AgentCard key={agent.id} agent={agent} />)}
              </div>
              {usingDemo && (
                <p className="section__disclaimer">
                  Demo advisors are for development and illustration only.
                </p>
              )}
            </>
          ) : (
            <EmptyState
              title="No advisors found"
              message="There are no advisor profiles to display at the moment."
              actionLabel="Visit our contact page"
              actionTo="/contact"
            />
          )}
        </div>
      </section>
      <section className="section section--white">
        <div className="container simple-cta">
          <div>
            <span className="eyebrow">Work With Us</span>
            <h2>Have a property to entrust to our team?</h2>
            <p>Tell us about your property and an advisor will be in touch.</p>
          </div>
          <Link to="/list-property" className="btn btn--gold">List Your Property <ArrowRight size={17} /></Link>
        </div>
      </section>
    </>
  )
}
