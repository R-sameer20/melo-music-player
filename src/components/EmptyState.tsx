import { Music2, Plus } from 'lucide-react'

export default function EmptyState({ title, description, action, actionLabel }: {
  title: string
  description: string
  action?: () => void
  actionLabel?: string
}) {
  return <div className="empty-state"><span className="empty-icon"><Music2 size={24} /></span><h3>{title}</h3><p>{description}</p>{action && <button className="button button-secondary" onClick={action}><Plus size={16} /> {actionLabel}</button>}</div>
}
