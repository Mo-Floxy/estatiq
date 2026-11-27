import { Link } from 'react-router-dom'
import { SearchX } from 'lucide-react'

export default function EmptyState({
  title = 'No properties found',
  message = 'Try adjusting your filters or exploring a different location.',
  actionLabel = 'Clear filters',
  actionTo,
  onAction,
}) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon"><SearchX size={30} /></span>
      <h3>{title}</h3>
      <p>{message}</p>
      {actionTo ? (
        <Link to={actionTo} className="btn btn--outline-dark">{actionLabel}</Link>
      ) : onAction ? (
        <button type="button" className="btn btn--outline-dark" onClick={onAction}>{actionLabel}</button>
      ) : null}
    </div>
  )
}
