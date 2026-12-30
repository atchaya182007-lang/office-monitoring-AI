import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Bell, CircleUserRound } from 'lucide-react'
import { checkHealth, DEMO } from '../../services/api'
import { useApi } from '../../hooks/useApi'
import { Status } from '../common/ui'

export default function Topbar() {
  const [open, setOpen] = useState(false)
  const health = useApi(checkHealth, [], 15000)
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-3">
      <span className="text-sm text-muted">{new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
      <div className="flex items-center gap-5">
        {DEMO ? <Status tone="warn">Demo data, not real records</Status>
          : health.loading ? <Status tone="muted">Checking backend</Status>
          : health.error ? <Status tone="bad">Backend unreachable</Status> : <Status tone="good">Backend connected</Status>}
        <div className="relative">
          <button aria-label="Notifications" aria-expanded={open} onClick={() => setOpen(!open)} className="cursor-pointer text-champagne"><Bell size={18} /></button>
          <AnimatePresence>
            {open && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="panel absolute right-0 z-20 mt-3 w-60 p-4 text-sm text-muted">No notifications.</motion.div>
            )}
          </AnimatePresence>
        </div>
        <span className="flex items-center gap-2 text-sm"><CircleUserRound size={22} className="text-gold" />Admin</span>
      </div>
    </header>
  )
}
