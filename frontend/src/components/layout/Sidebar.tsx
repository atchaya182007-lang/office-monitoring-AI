import { NavLink, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import { BarChart3, Cctv, LayoutDashboard, Users } from 'lucide-react'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/employees', label: 'Employees', icon: Users },
  { to: '/cameras', label: 'Live Cameras', icon: Cctv },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
]

export default function Sidebar() {
  const { pathname } = useLocation()
  return (
    <aside className="sticky top-0 flex h-screen w-16 shrink-0 flex-col border-r border-line bg-onyx lg:w-60">
      <div className="flex items-center gap-3 px-4 py-5">
        <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden className="shrink-0">
          <motion.path d="M16 2 30 16 16 30 2 16Z" fill="none" stroke="#d4af37" strokeWidth="1.5"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4 }} />
          <circle cx="16" cy="16" r="4" fill="#d4af37" />
        </svg>
        <span className="hidden font-display text-lg leading-tight text-champagne lg:block">Office Monitoring AI</span>
      </div>
      <nav className="mt-2 flex flex-col gap-1 px-2">
        {links.map(({ to, label, icon: Icon }) => {
          const active = to === '/' ? pathname === '/' : pathname.startsWith(to)
          return (
            <NavLink key={to} to={to} aria-label={label} className={`relative flex items-center gap-3 rounded px-3 py-2.5 text-sm transition-colors ${active ? 'text-ink' : 'text-muted hover:text-champagne'}`}>
              {active && <motion.span layoutId="nav-active" className="absolute inset-0 rounded bg-gradient-to-r from-gold to-champagne" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
              <Icon size={18} className="relative shrink-0" />
              <span className="relative hidden font-semibold lg:block">{label}</span>
            </NavLink>
          )
        })}
      </nav>
      <p className="mt-auto hidden p-4 text-xs leading-relaxed text-muted lg:block">No face recognition. Activity labels are observations, not productivity scores.</p>
    </aside>
  )
}
