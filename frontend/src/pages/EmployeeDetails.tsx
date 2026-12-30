import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, Download, FileText } from 'lucide-react'
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import EmployeeProfile from '../components/employees/EmployeeProfile'
import WorkDone from '../components/employees/WorkDone'
import { tooltipProps } from '../components/dashboard/ActivityChart'
import { ActivityTag, Async, Confidence, Empty, PageHeader, Panel } from '../components/common/ui'
import { useApi } from '../hooks/useApi'
import { getEmployeeDetail } from '../services/employeeService'
import { countByActivity, isUncertain } from '../utils/activity'
import { daysAgo, fmtDateTime, fmtDuration, fmtTime, isoDay } from '../utils/format'
import { exportCSV, exportPDF } from '../utils/export'

export default function EmployeeDetails() {
  const { id = '' } = useParams()
  const [from, setFrom] = useState(daysAgo(6))
  const [to, setTo] = useState(isoDay())
  const state = useApi(() => getEmployeeDetail(id, from, to), [id, from, to])
  const events = state.data?.events ?? []
  const name = `${id}_${from}_to_${to}`

  return (
    <>
      <Link to="/employees" className="mb-3 inline-flex items-center gap-2 text-sm text-champagne hover:underline"><ArrowLeft size={15} />All employees</Link>
      <PageHeader title="Employee details">
        <input type="date" className="field" aria-label="From date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} />
        <input type="date" className="field" aria-label="To date" value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} />
        <button className="btn" disabled={!events.length} onClick={() => exportCSV(events, name)}><Download size={15} />Export CSV</button>
        <button className="btn" disabled={!events.length} onClick={() => exportPDF(events, `Activity report: ${id}`, `${from} to ${to}`, name)}><FileText size={15} />Export PDF</button>
      </PageHeader>
      <Async state={state}>{(d) => {
        const latest = d.attendance[d.attendance.length - 1]
        const counts = countByActivity(d.events)
        const low = d.events.filter((e) => e.activity !== 'unknown' && isUncertain(e)).length
        const unknown = d.events.filter((e) => e.activity === 'unknown').length
        const reviewed = d.events.filter((e) => e.review_status !== 'unreviewed').length
        return (
          <div className="grid gap-4 xl:grid-cols-3">
            <div className="xl:col-span-3"><EmployeeProfile employee={d.employee} /></div>
            <WorkDone employeeId={id} from={from} to={to} />
            <Panel title="Attendance" className="xl:col-span-2">
              {!latest ? <Empty text="No attendance recorded in this range." /> : (
                <>
                  <dl className="mb-4 flex flex-wrap gap-8">
                    {[['Check-in', fmtTime(latest.check_in)], ['Check-out', fmtTime(latest.check_out)], ['Recorded presence', fmtDuration(latest.presence_minutes)]].map(([k, v]) => (
                      <div key={k}><dt className="text-sm text-muted">{k} on {latest.date}</dt><dd className="font-display text-3xl text-champagne">{v}</dd></div>
                    ))}
                  </dl>
                  <div className="overflow-x-auto"><table className="table">
                    <thead><tr><th>Date</th><th>Check-in</th><th>Check-out</th><th>Presence</th></tr></thead>
                    <tbody>{d.attendance.map((a) => <tr key={a.date}><td>{a.date}</td><td>{fmtTime(a.check_in)}</td><td>{fmtTime(a.check_out)}</td><td>{fmtDuration(a.presence_minutes)}</td></tr>)}</tbody>
                  </table></div>
                </>
              )}
            </Panel>
            <Panel title="Coverage and uncertainty">
              <ul className="space-y-2 text-sm">
                <li>{low} low-confidence predictions</li><li>{unknown} unclassified activities</li><li>{reviewed} of {d.events.length} events human-reviewed</li>
              </ul>
              <ul className="mt-4 space-y-3 border-t border-line pt-4 text-sm">
                {d.gaps.length === 0 && <li className="text-muted">No coverage gaps reported.</li>}
                {d.gaps.map((g, i) => (
                  <li key={i} className="border-l-2 border-warn pl-3">
                    <p className="text-warn">{g.kind === 'missing_coverage' ? 'Missing camera coverage' : 'Tracking interrupted'}</p>
                    <p>{g.note}</p><p className="text-muted">{fmtDateTime(g.start)} to {g.end ? fmtDateTime(g.end) : 'now'}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted">A person leaving camera view does not mean they are absent.</p>
            </Panel>
            <Panel title="Activity observations" className="xl:col-span-2">
              <div className="h-96"><ResponsiveContainer>
                <BarChart data={counts} layout="vertical">
                  <XAxis type="number" allowDecimals={false} stroke="#a79c80" fontSize={12} />
                  <YAxis type="category" interval={0} dataKey="name" width={170} stroke="#a79c80" fontSize={12} />
                  <Tooltip {...tooltipProps} />
                  <Bar dataKey="value" name="Events" animationDuration={1100}>{counts.map((c) => <Cell key={c.key} fill={c.color} />)}</Bar>
                </BarChart>
              </ResponsiveContainer></div>
            </Panel>
            <Panel title="Timeline">
              {d.events.length === 0 ? <Empty text="No observations in this range." /> : (
                <ol className="relative max-h-96 overflow-y-auto">
                  {d.events.slice(0, 100).map((e, i) => (
                    <motion.li key={e.id} className="relative border-l border-gold/50 pb-4 pl-4 text-sm" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.5) }}>
                      <span className="absolute -left-[4px] top-1.5 size-[7px] rotate-45 bg-gold" />
                      <p className="text-xs text-muted">{fmtDateTime(e.timestamp)}, {e.camera_name}, {e.zone}</p>
                      <ActivityTag activity={e.activity} />
                      <p className="text-xs"><Confidence value={e.confidence} /><span className="ml-2 capitalize text-muted">{e.review_status}</span></p>
                    </motion.li>
                  ))}
                  {d.events.length > 100 && <li className="text-xs text-muted">Showing the latest 100. Export CSV for all {d.events.length}.</li>}
                </ol>
              )}
            </Panel>
          </div>
        )
      }}</Async>
    </>
  )
}
