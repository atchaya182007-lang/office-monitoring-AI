
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, Download, FileText } from 'lucide-react'
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import EmployeeProfile from '../components/employees/EmployeeProfile'
import WorkDone from '../components/employees/WorkDone'
import { tooltipProps } from '../components/dashboard/ActivityChart'
import {
  ActivityTag,
  Async,
  Confidence,
  Empty,
  PageHeader,
  Panel,
} from '../components/common/ui'

import { useApi } from '../hooks/useApi'
import { getEmployeeDetail } from '../services/employeeService'
import {
  durationByActivity,
  formatDuration,
} from '../utils/activity'
import {
  daysAgo,
  fmtDateTime,
  fmtDuration,
  fmtTime,
  isoDay,
} from '../utils/format'
import { exportCSV, exportPDF } from '../utils/export'

export default function EmployeeDetails() {
  const { id = '' } = useParams()
  const [from, setFrom] = useState(daysAgo(6))
  const [to, setTo] = useState(isoDay())

  const state = useApi(
    () => getEmployeeDetail(id, from, to),
    [id, from, to]
  )

  const events = state.data?.events ?? []
  const name = `${id}_${from}_to_${to}`

  return (
    <>
      <Link
        to="/employees"
        className="mb-3 inline-flex items-center gap-2 text-sm text-champagne hover:underline"
      >
        <ArrowLeft size={15} />
        All employees
      </Link>

      <PageHeader title="Employee details">
        <input
          type="date"
          className="field"
          aria-label="From date"
          value={from}
          max={to}
          onChange={(e) => e.target.value && setFrom(e.target.value)}
        />

        <input
          type="date"
          className="field"
          aria-label="To date"
          value={to}
          min={from}
          onChange={(e) => e.target.value && setTo(e.target.value)}
        />

        <button
          className="btn"
          disabled={!events.length}
          onClick={() => exportCSV(events, name)}
        >
          <Download size={15} />
          Export CSV
        </button>

        <button
          className="btn"
          disabled={!events.length}
          onClick={() =>
            exportPDF(
              events,
              `Activity report: ${id}`,
              `${from} to ${to}`,
              name
            )
          }
        >
          <FileText size={15} />
          Export PDF
        </button>
      </PageHeader>

      <Async state={state}>
        {(d) => {
          const latest = d.attendance[d.attendance.length - 1]
          const durations = durationByActivity(d.events)

          return (
            <div className="grid gap-4 xl:grid-cols-3">
              <div className="xl:col-span-3">
                <EmployeeProfile employee={d.employee} />
              </div>

              <WorkDone employeeId={id} from={from} to={to} />

              <Panel title="Attendance" className="xl:col-span-2">
                {!latest ? (
                  <Empty text="No attendance recorded in this range." />
                ) : (
                  <>
                    <dl className="mb-4 flex flex-wrap gap-8">
                      {[
                        ['Check-in', fmtTime(latest.check_in)],
                        ['Check-out', fmtTime(latest.check_out)],
                        ['Recorded presence', fmtDuration(latest.presence_minutes)],
                      ].map(([k, v]) => (
                        <div key={k}>
                          <dt className="text-sm text-muted">
                            {k} on {latest.date}
                          </dt>
                          <dd className="font-display text-3xl text-champagne">
                            {v}
                          </dd>
                        </div>
                      ))}
                    </dl>

                    <div className="overflow-x-auto">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Check-in</th>
                            <th>Check-out</th>
                            <th>Presence</th>
                          </tr>
                        </thead>
                        <tbody>
                          {d.attendance.map((a) => (
                            <tr key={a.date}>
                              <td>{a.date}</td>
                              <td>{fmtTime(a.check_in)}</td>
                              <td>{fmtTime(a.check_out)}</td>
                              <td>{fmtDuration(a.presence_minutes)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </Panel>

              <Panel title="Activity Duration" className="xl:col-span-2">
                {d.events.length === 0 ? (
                  <Empty text="No activity observations in this range." />
                ) : (
                  <div className="h-96">
                    <ResponsiveContainer>
                      <BarChart data={durations} layout="vertical">
                        <XAxis
                          type="number"
                          stroke="#a79c80"
                          fontSize={12}
                          tickFormatter={(value) => formatDuration(value)}
                        />
                        <YAxis
                          type="category"
                          interval={0}
                          dataKey="name"
                          width={170}
                          stroke="#a79c80"
                          fontSize={12}
                        />
                        <Tooltip
                          {...tooltipProps}
                          formatter={(value) => formatDuration(Number(value))}
                        />
                        <Bar
                          dataKey="seconds"
                          name="Time spent"
                          animationDuration={1100}
                        >
                          {durations.map((item) => (
                            <Cell
                              key={item.key}
                              fill={item.color}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Panel>


            </div>
          )
        }}
      </Async>
    </>
  )
}
