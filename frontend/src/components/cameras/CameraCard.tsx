import { motion } from 'motion/react'
import { Maximize2 } from 'lucide-react'
import type { Camera } from '../../types'
import { fmtDateTime } from '../../utils/format'
import { cameraText, cameraTone, Status } from '../common/ui'
import LiveFeed from './LiveFeed'

export default function CameraCard({ camera, overlays, onExpand }: { camera: Camera; overlays: boolean; onExpand: () => void }) {
  return (
    <motion.article layout className="panel overflow-hidden hover:!border-gold">
      <LiveFeed camera={camera} overlays={overlays} />
      <div className="flex items-center justify-between gap-3 p-4">
        <div><h2 className="text-lg">{camera.name}</h2><p className="text-xs text-muted">{camera.zone}, updated {fmtDateTime(camera.last_updated)}</p></div>
        <div className="flex items-center gap-3">
          <Status tone={cameraTone[camera.status]}>{cameraText[camera.status]}</Status>
          <button className="btn !p-2" aria-label={`Expand ${camera.name}`} onClick={onExpand}><Maximize2 size={15} /></button>
        </div>
      </div>
    </motion.article>
  )
}
