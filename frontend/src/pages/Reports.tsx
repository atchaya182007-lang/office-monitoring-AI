
import { useState } from 'react'
import { Download, FileText } from 'lucide-react'
import ReportFilters, { REPORT_TYPES } from '../components/reports/ReportFilters'
import ReportCharts from '../components/reports/ReportCharts'
import { Async, PageHeader } from '../components/common/ui'
import { useApi } from '../hooks/useApi'
import { getReport } from '../services/reportService'
import { getEmployees } from '../services/employeeService'
import { getCameras } from '../services/cameraService'
import { daysAgo, isoDay } from '../utils/format'
import { exportCSV, exportPDF } from '../utils/export'
import { activityLabel } from '../utils/activity'
import type { ActivityLabel, ReportFilterValues } from '../types'

export default function Reports() {
  const [f, setF] = useState<ReportFilterValues>({
    type: 'weekly',
    from: daysAgo(6),
    to: isoDay(),
    department: '',
    employee_id: '',
    camera_id: '',
    zone: '',
    activity: '',
  })

  const report = useApi(() => getReport(f), Object.values(f))
  const employees = useApi(() => getEmployees(isoDay()), [])
  const cameras = useApi(getCameras, [])

  const events = report.data ?? []
  const title = `${REPORT_TYPES.find(([k]) => k === f.type)?.[1]} report`
  const file = `${f.type}_${f.from}_to_${f.to}`

  const applied = [
    `${f.from} to ${f.to}`,
    f.department,
    f.employee_id,
    cameras.data?.find((c) => c.id === f.camera_id)?.name,
    f.zone,
    f.activity && activityLabel(f.activity as ActivityLabel),
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <>
      <PageHeader
        title="Reports"
        note={
          report.data
            ? `${events.length} events: ${applied}`
            : 'Historical office activity'
        }
      >
        <button
          className="btn"
          disabled={!events.length}
          onClick={() => exportCSV(events, file)}
        >
          <Download size={15} />
          Export CSV
        </button>

        <button
          className="btn"
          disabled={!events.length}
          onClick={() => exportPDF(events, title, applied, file)}
        >
          <FileText size={15} />
          Export PDF
        </button>
      </PageHeader>

      <ReportFilters
        value={f}
        onChange={setF}
        employees={employees.data ?? []}
        cameras={cameras.data ?? []}
      />

      <Async
        state={report}
        empty="No events match these filters. Widen the date range or clear a filter."
      >
        {(d) => <ReportCharts events={d} />}
      </Async>
    </>
  )
}
