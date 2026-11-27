import { BadgeCheck, Columns3, ScanEye, ShieldCheck, Sparkles } from 'lucide-react'

const iconMap = { ShieldCheck, ScanEye, BadgeCheck, Columns3, Sparkles }

export default function WhyChooseItem({ item }) {
  const Icon = iconMap[item.icon] || Sparkles

  return (
    <div className="why-item">
      <span className="why-item__icon"><Icon size={22} strokeWidth={1.6} /></span>
      <h3>{item.title}</h3>
      <p>{item.description}</p>
    </div>
  )
}
