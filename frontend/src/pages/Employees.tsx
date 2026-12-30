import { useState } from 'react'
import EmployeeFilters, { type EmployeeFilterValues } from '../components/employees/EmployeeFilters'
import EmployeeTable from '../components/employees/EmployeeTable'
import { Async, PageHeader, Panel } from '../components/common/ui'
import { useApi } from '../hooks/useApi'
import { getEmployees } from '../services/employeeService'
import { isoDay } from '../utils/format'

export default function Employees() {
  const [f, setF] = useState<EmployeeFilterValues>({ search: '', department: '', status: '', activity: '', date: isoDay() })
  const state = useApi(() => getEmployees(f.date), [f.date])
  const all = state.data ?? []
  const q = f.search.trim().toLowerCase()
  const shown = all.filter((e) =>
    (!q || e.name.toLowerCase().includes(q) || e.employee_id.toLowerCase().includes(q)) &&
    (!f.department || e.department === f.department) &&
    (!f.status || e.attendance_status === f.status) &&
    (!f.activity || e.current_activity === f.activity))

  return (
    <>
      <PageHeader title="Employees" note={state.data ? `${shown.length} of ${all.length} employees` : 'Attendance and latest activity'} />
      <Panel>
        <EmployeeFilters value={f} onChange={setF} departments={[...new Set(all.map((e) => e.department))]} />
        <Async state={state} empty="No employee records for this date.">{() => <EmployeeTable employees={shown} />}</Async>
      </Panel>
    </>
  )
}
