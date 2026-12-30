import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import type { Employee } from '../../types'
import { fmtTime } from '../../utils/format'
import { ActivityTag, Empty } from '../common/ui'

export default function EmployeeTable({ employees }: { employees: Employee[] }) {
  const navigate = useNavigate()
  if (!employees.length) return <Empty text="No employees match these filters." />
  return (
    <div className="overflow-x-auto">
      <table className="table">
        <thead><tr><th>Employee ID</th><th>Name</th><th>Department</th><th>Check-in</th><th>Check-out</th><th>Current activity</th></tr></thead>
        <tbody>
          {employees.map((e, i) => (
            <motion.tr key={e.employee_id} className="cursor-pointer hover:bg-raised" onClick={() => navigate(`/employees/${encodeURIComponent(e.employee_id)}`)}
              initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i * 0.03, 0.4) }}>
              <td className="tabular-nums text-muted">{e.employee_id}</td>
              <td><Link className="font-semibold text-champagne hover:underline" to={`/employees/${encodeURIComponent(e.employee_id)}`} onClick={(ev) => ev.stopPropagation()}>{e.name}</Link></td>
              <td>{e.department}</td><td>{fmtTime(e.check_in)}</td><td>{fmtTime(e.check_out)}</td>
              <td><ActivityTag activity={e.current_activity} /></td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
