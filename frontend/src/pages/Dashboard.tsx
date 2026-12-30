import { Activity, Cctv, UserCheck, Users } from 'lucide-react'
import KPICard from '../components/dashboard/KPICard'
import { Distribution, InteractionLine, TotalTrend } from '../components/dashboard/ActivityChart'
import WorkstationTimeList from '../components/dashboard/WorkstationTime'
import PersonTimeline from '../components/dashboard/PersonTimeline'
import CameraStatus from '../components/dashboard/CameraStatus'
import RecentEvents from '../components/dashboard/RecentEvents'
import { Async, PageHeader, Panel, Status } from '../components/common/ui'
import { useApi } from '../hooks/useApi'
import { useLiveFeed } from '../hooks/useLiveFeed'
import { getHourly, getRecentEvents, getSummary, getTodayEvents, getWorkstationTime } from '../services/dashboardService'
import { getEmployees } from '../services/employeeService'
import { isoDay } from '../utils/format'
import { getCameras } from '../services/cameraService'
import { ACTIVITIES } from '../utils/activity'
import type { HourlyBucket } from '../types'
import { DEMO } from '../services/api'

const posture = (d: HourlyBucket[]) => {
  const sum = (...keys: (keyof HourlyBucket['counts'])[]) => d.reduce((t, b) => t + keys.reduce((s, k) => s + (b.counts[k] ?? 0), 0), 0)
  return [
    { name: 'Sitting', value: sum('Sitting', 'Typing', 'Writing', 'Reading_Documents'), color: ACTIVITIES.Typing.color },
    { name: 'Standing / Walking', value: sum('Standing', 'Walking'), color: ACTIVITIES.Standing.color },
    { name: 'Other or unknown', value: sum('Scrolling_Phone', 'Group_Discussion', 'eating', 'Phone_Call', 'Presentation', 'unknown'), color: ACTIVITIES.unknown.color },
  ]
}

export default function Dashboard() {
  const summary = useApi(getSummary, [], 30000)
  const hourly = useApi(getHourly, [], 60000)
  const cameras = useApi(getCameras, [], 15000)
  const events = useApi(getRecentEvents, [], 30000)
  const workTime = useApi(getWorkstationTime, [], 60000)
  const today = useApi(getTodayEvents, [], 60000)
  const staff = useApi(() => getEmployees(isoDay()), [])
  const live = useLiveFeed((m) => { if (m.type === 'activity') events.reload() })

  return (
    <>
      <PageHeader title="Dashboard" note="Office activity today">
        {!DEMO && <Status tone={live ? 'good' : 'warn'}>{live ? 'Live updates on' : 'Live updates reconnecting'}</Status>}
      </PageHeader>
      <Async state={summary}>{(s) => (
        <div className="panel flex flex-wrap divide-line !border-gold/50 lg:divide-x">
          <KPICard label="Total employees" value={s.total_employees} icon={Users} />
          <KPICard label="Present today" value={s.present_today} icon={UserCheck} />
          <KPICard label="Active cameras" value={s.active_cameras} icon={Cctv} />
          <KPICard label="Activity events" value={s.activity_events} icon={Activity} />
        </div>
      )}</Async>
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel title="Workstation time today (8 hour day)" className="xl:col-span-3"><Async state={workTime} empty="No time recorded today.">{(w) => <WorkstationTimeList people={w} />}</Async></Panel>
        <Panel title="Activity by person today" className="xl:col-span-3"><Async state={today} empty="No activity observed today.">{(e) => <PersonTimeline events={e} employees={staff.data ?? []} />}</Async></Panel>
        <Panel title="Sitting, standing, walking"><Async state={hourly}>{(d) => <Distribution data={posture(d)} />}</Async></Panel>
        <Panel title="Hourly trend"><Async state={hourly}>{(d) => <TotalTrend data={d} />}</Async></Panel>
        <Panel title="Typing activity"><Async state={hourly}>{(d) => <InteractionLine data={d} />}</Async></Panel>
        <Panel title="Camera status" className="xl:col-span-3"><Async state={cameras} empty="No cameras are registered.">{(c) => <CameraStatus cameras={c} />}</Async></Panel>
        <Panel title="Recent activity" className="xl:col-span-3"><Async state={events} empty="No activity events yet.">{(e) => <RecentEvents events={e} onReviewed={events.reload} />}</Async></Panel>
      </div>
    </>
  )
}
