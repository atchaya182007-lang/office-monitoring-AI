import type { ActivityEvent, Employee } from '../../types'
import { fmtTime } from '../../utils/format'
import { isUncertain } from '../../utils/activity'
import { ActivityTag } from '../common/ui'

export default function PersonTimeline({ events, employees }: { events: ActivityEvent[]; employees: Employee[] }) {
  // one row per person, keeping only the moments their activity changed
  const rows = new Map<string, ActivityEvent[]>()
  for (const e of [...events].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp))) {
    const key = e.employee_id ?? e.person_id // unmatched people stay pseudonymous
    const list = rows.get(key) ?? []
    if (list[list.length - 1]?.activity !== e.activity) list.push(e)
    rows.set(key, list)
  }
  return (
    <ul className="divide-y divide-line">
      {[...rows].sort(([a], [b]) => a.localeCompare(b)).map(([key, list]) => (
        <li key={key} className="flex gap-4 py-3">
          <span className="w-44 shrink-0 truncate text-sm font-semibold text-champagne">{employees.find((p) => p.employee_id === key)?.name ?? key}</span>
          <ol className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1" tabIndex={0}>
            {list.map((e) => (
              <li key={e.id} className={`shrink-0 rounded border px-3 py-1.5 text-xs ${isUncertain(e) ? 'border-dashed border-warn' : 'border-line'}`}>
                <span className="block text-muted">{fmtTime(e.timestamp)}{isUncertain(e) && ', uncertain'}</span>
                <ActivityTag activity={e.activity} />
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ul>
  )
}
