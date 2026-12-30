import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { RefreshCw, X } from 'lucide-react'
import CameraGrid from '../components/cameras/CameraGrid'
import LiveFeed from '../components/cameras/LiveFeed'
import { Async, cameraText, cameraTone, PageHeader, Status } from '../components/common/ui'
import { useApi } from '../hooks/useApi'
import { useLiveFeed } from '../hooks/useLiveFeed'
import { getCameras } from '../services/cameraService'
import { DEMO } from '../services/api'
import type { Detection } from '../types'
import { fmtDateTime } from '../utils/format'

export default function LiveCameras() {
  const state = useApi(getCameras, [], 10000)
  const [live, setLive] = useState<Record<string, Detection[]>>({})
  const [selected, setSelected] = useState<string>()
  const [overlays, setOverlays] = useState(true)
  const connected = useLiveFeed((m) => { if (m.type === 'detections') setLive((p) => ({ ...p, [m.camera_id]: m.data })) })
  useEffect(() => { if (!connected) setLive({}) }, [connected]) // never keep stale boxes on screen

  const cameras = state.data?.map((c) => ({ ...c, detections: live[c.id] ?? c.detections }))
  const open = cameras?.find((c) => c.id === selected)
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setSelected(undefined)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [])

  return (
    <>
      <PageHeader title="Live cameras" note="Authorised feeds with pseudonymous tracking IDs">
        {!DEMO && <Status tone={connected ? 'good' : 'warn'}>{connected ? 'Detections live' : 'Detections reconnecting'}</Status>}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-gold" checked={overlays} onChange={(e) => setOverlays(e.target.checked)} />Show AI overlays</label>
        <button className="btn" onClick={state.reload}><RefreshCw size={15} />Check connection</button>
      </PageHeader>
      <Async state={{ ...state, data: cameras }} empty="No cameras are registered.">{(c) => <CameraGrid cameras={c} overlays={overlays} onSelect={setSelected} />}</Async>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-30 grid place-items-center overflow-y-auto bg-black/85 p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelected(undefined)}>
            <motion.div role="dialog" aria-modal="true" aria-label={open.name} className="panel w-full max-w-5xl !border-gold" initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between p-4"><h2 className="text-2xl text-champagne">{open.name}</h2><button autoFocus className="btn !p-2" aria-label="Close" onClick={() => setSelected(undefined)}><X size={16} /></button></div>
              <LiveFeed camera={open} overlays={overlays} />
              <div className="flex flex-wrap gap-6 p-4 text-sm">
                <span>Zone: {open.zone}</span><Status tone={cameraTone[open.status]}>{cameraText[open.status]}</Status>
                <span>Updated {fmtDateTime(open.last_updated)}</span><span>{open.status === 'online' ? open.detections?.length ?? 0 : 0} people detected</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
