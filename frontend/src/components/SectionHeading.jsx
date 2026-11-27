import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

export default function SectionHeading({ eyebrow, title, description, actionLabel, actionTo, align = 'left' }) {
  return (
    <div className={`section-heading section-heading--${align}`}>
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {actionLabel && actionTo && (
        <Link to={actionTo} className="text-link">
          {actionLabel} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  )
}
