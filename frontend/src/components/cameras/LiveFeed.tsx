import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { VideoOff } from 'lucide-react'
import type { Camera } from '../../types'
import { streamSrc } from '../../services/cameraService'
import { activityLabel, isUncertain } from '../../utils/activity'
import { fmtConfidence } from '../../utils/format'

export default function LiveFeed({ camera, overlays }: { camera: Camera; overlays: boolean }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [camera.stream_url, camera.status, camera.last_updated])
  const online = camera.status === 'online'
  const hasVideo = online && camera.stream_url && !failed

  // The frame follows the video's own aspect ratio so overlay boxes stay aligned
  return (
    <div className={`relative w-full overflow-hidden bg-black ${hasVideo ? '' : 'aspect-video'}`}>
      {hasVideo
        ? <img className="block w-full" src={streamSrc(camera.stream_url!)} alt={`Live feed from ${camera.name}`} onError={() => setFailed(true)} />
        : <div className="absolute inset-0 grid place-content-center justify-items-center gap-2 text-sm text-muted"><VideoOff className="text-gold" />
            {!online ? 'Feed unavailable' : failed ? 'Couldn’t open the video stream' : 'No video stream configured'}
          </div>}
      {online && !failed && overlays && camera.detections?.map((d) => {
        const unsure = isUncertain(d)
        return (
          <motion.div key={d.track_id} className={`absolute border ${unsure ? 'border-dashed border-warn' : 'border-gold'}`} initial={false}
            animate={{ left: `${d.box.x * 100}%`, top: `${d.box.y * 100}%`, width: `${d.box.w * 100}%`, height: `${d.box.h * 100}%` }}>
            <span className={`absolute -top-px left-0 -translate-y-full whitespace-nowrap px-1 text-[10px] font-semibold text-ink ${unsure ? 'bg-warn' : 'bg-gold'}`}>
              {d.track_id}, {unsure ? 'uncertain: ' : ''}{activityLabel(d.activity)} {fmtConfidence(d.confidence)}
            </span>
          </motion.div>
        )
      })}
    </div>
  )
}
