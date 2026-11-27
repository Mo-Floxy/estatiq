import { Link } from 'react-router-dom'
import { ArrowUpRight, Briefcase, Mail, MapPin, Phone } from 'lucide-react'

export default function AgentCard({ agent }) {
  return (
    <article className="agent-card">
      <div className="agent-card__photo">
        <img src={agent.image} alt={agent.name} loading="lazy" />
        <span className="agent-card__experience"><Briefcase size={13} /> {agent.experience} yrs</span>
      </div>
      <div className="agent-card__body">
        <span className="agent-card__role">{agent.role}</span>
        <h3>{agent.name}</h3>
        <p className="agent-card__location"><MapPin size={14} /> {agent.location}</p>
        <p className="agent-card__bio">{agent.bio}</p>
        <div className="agent-card__contact">
          <a href={`mailto:${agent.email}`}><Mail size={14} /> Email</a>
          <a href={`tel:${agent.phone.replace(/\s/g, '')}`}><Phone size={14} /> Call</a>
          <Link to={`/contact?agent=${agent.id}`}>Inquiry <ArrowUpRight size={14} /></Link>
        </div>
      </div>
    </article>
  )
}
