import { Search } from 'lucide-react'
import { ACTIVITIES, ACTIVITY_KEYS } from '../../utils/activity'

export interface EmployeeFilterValues { search: string; department: string; status: string; activity: string; date: string }

export default function EmployeeFilters({ value, departments, onChange }: { value: EmployeeFilterValues; departments: string[]; onChange: (v: EmployeeFilterValues) => void }) {
  const set = (patch: Partial<EmployeeFilterValues>) => onChange({ ...value, ...patch })
  return (
    <div className="mb-4 flex flex-wrap gap-3">
      <label className="relative min-w-60 flex-1">
        <Search size={15} className="absolute left-3 top-3 text-gold" />
        <input className="field w-full !pl-9" placeholder="Search by ID or name" aria-label="Search by ID or name" value={value.search} onChange={(e) => set({ search: e.target.value })} />
      </label>
      <select className="field" aria-label="Department" value={value.department} onChange={(e) => set({ department: e.target.value })}>
        <option value="">All departments</option>{departments.map((d) => <option key={d}>{d}</option>)}
      </select>
      <select className="field" aria-label="Attendance status" value={value.status} onChange={(e) => set({ status: e.target.value })}>
        <option value="">Any attendance</option><option value="present">Present</option><option value="checked_out">Checked out</option><option value="not_recorded">Not recorded</option>
      </select>
      <select className="field" aria-label="Current activity" value={value.activity} onChange={(e) => set({ activity: e.target.value })}>
        <option value="">Any activity</option>{ACTIVITY_KEYS.map((k) => <option key={k} value={k}>{ACTIVITIES[k].label}</option>)}
      </select>
      <input type="date" className="field" aria-label="Date" value={value.date} onChange={(e) => e.target.value && set({ date: e.target.value })} />
    </div>
  )
}
