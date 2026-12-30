import type { Camera } from '../../types'
import { fmtDateTime } from '../../utils/format'
import { cameraText, cameraTone, Status } from '../common/ui'

export default function CameraStatus({ cameras }: { cameras: Camera[] }) {
  return (
    <ul className="divide-y divide-line">
      {cameras.map((c) => (
        <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
          <div><p className="font-semibold">{c.name}</p><p className="text-xs text-muted">{c.zone}</p></div>
          <div className="text-right"><Status tone={cameraTone[c.status]}>{cameraText[c.status]}</Status><p className="text-xs text-muted">Updated {fmtDateTime(c.last_updated)}</p></div>
        </li>
      ))}
    </ul>
  )
}
