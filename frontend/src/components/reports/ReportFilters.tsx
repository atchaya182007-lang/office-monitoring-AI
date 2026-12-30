import type { Camera, Employee, ReportFilterValues } from '../../types'
import { ACTIVITIES, ACTIVITY_KEYS } from '../../utils/activity'
import { daysAgo, isoDay } from '../../utils/format'

export const REPORT_TYPES: [string, string][] = [['daily', 'Daily activity'], ['weekly', 'Weekly activity'], ['employee', 'Employee activity'], ['department', 'Department activity'], ['camera', 'Camera monitoring'], ['distribution', 'Activity distribution']]

export default function ReportFilters({ value, employees, cameras, onChange }: { value: ReportFilterValues; employees: Employee[]; cameras: Camera[]; onChange: (v: ReportFilterValues) => void }) {
  const set = (patch: Partial<ReportFilterValues>) => onChange({ ...value, ...patch })
  const select = (key: keyof ReportFilterValues, all: string, options: [string, string][]) => (
    <select className="field" aria-label={all} value={value[key]} onChange={(e) => set({ [key]: e.target.value })}>
      <option value="">{all}</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  )
  const uniq = (list: string[]) => [...new Set(list)].map((v): [string, string] => [v, v])
  return (
    <div className="panel mb-4 space-y-3 p-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Report type">
        {REPORT_TYPES.map(([key, label]) => (
          <button key={key} aria-pressed={value.type === key} className={`btn ${value.type === key ? '!bg-gold !text-ink' : '!border-line'}`}
            onClick={() => set({ type: key, ...(key === 'daily' ? { from: isoDay(), to: isoDay() } : key === 'weekly' ? { from: daysAgo(6), to: isoDay() } : {}) })}>{label}</button>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <input type="date" className="field" aria-label="From date" value={value.from} max={value.to} onChange={(e) => e.target.value && set({ from: e.target.value })} />
        <input type="date" className="field" aria-label="To date" value={value.to} min={value.from} onChange={(e) => e.target.value && set({ to: e.target.value })} />
        {select('department', 'All departments', uniq(employees.map((e) => e.department)))}
        {select('employee_id', 'All employees', employees.map((e) => [e.employee_id, `${e.employee_id} ${e.name}`]))}
        {select('camera_id', 'All cameras', cameras.map((c) => [c.id, c.name]))}
        {select('zone', 'All zones', uniq(cameras.map((c) => c.zone)))}
        {select('activity', 'All activities', ACTIVITY_KEYS.map((k) => [k, ACTIVITIES[k].label]))}
      </div>
    </div>
  )
}
