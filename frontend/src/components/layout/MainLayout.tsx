import { Suspense } from 'react'
import { useLocation, useOutlet } from 'react-router-dom'
import { motion } from 'motion/react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

export default function MainLayout() {
  const { pathname } = useLocation()
  const outlet = useOutlet()
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="min-w-0 flex-1">
        <Topbar />
        <motion.main key={pathname} className="mx-auto max-w-[1500px] p-6" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <Suspense fallback={<p className="text-muted">Loading page</p>}>{outlet}</Suspense>
        </motion.main>
      </div>
    </div>
  )
}
