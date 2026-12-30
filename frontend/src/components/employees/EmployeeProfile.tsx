import type { Employee } from '../../types'
import { ActivityTag } from '../common/ui'

const statusText = { present: 'Present', checked_out: 'Checked out', not_recorded: 'Attendance not recorded' }

export default function EmployeeProfile({ employee: e }: { employee: Employee }) {
  return (
    <div className="panel flex flex-wrap items-center gap-6 !border-gold/50 p-5">
      <div aria-hidden className="grid size-16 place-items-center rounded-full border border-gold font-display text-2xl text-champagne">{e.name.charAt(0)}</div>
      <div className="mr-auto"><h2 className="text-2xl">{e.name}</h2><p className="text-sm text-muted">{e.employee_id}, {e.department}</p></div>
      <div className="text-sm"><p>{statusText[e.attendance_status]}</p><p className="text-muted"><ActivityTag activity={e.current_activity} /></p></div>
    </div>
  )
}
