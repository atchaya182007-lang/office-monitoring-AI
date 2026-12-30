import type { Camera } from '../../types'
import CameraCard from './CameraCard'

export default function CameraGrid({ cameras, overlays, onSelect }: { cameras: Camera[]; overlays: boolean; onSelect: (id: string) => void }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {cameras.map((c) => <CameraCard key={c.id} camera={c} overlays={overlays} onExpand={() => onSelect(c.id)} />)}
    </div>
  )
}
