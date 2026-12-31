
import { Cctv, UserCheck, Users, Activity } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import KPICard from '../components/dashboard/KPICard'

import WorkstationTimeList from '../components/dashboard/WorkstationTime'
import PersonTimeline from '../components/dashboard/PersonTimeline'
import CameraStatus from '../components/dashboard/CameraStatus'
import RecentEvents from '../components/dashboard/RecentEvents'
import { Async, PageHeader, Panel, Status } from '../components/common/ui'
import { useApi } from '../hooks/useApi'
import { useLiveFeed } from '../hooks/useLiveFeed'
import {
  getHourly,
  getRecentEvents,
  getSummary,
  getTodayEvents,
  getWorkstationTime,
} from '../services/dashboardService'
import { getEmployees } from '../services/employeeService'
import { isoDay } from '../utils/format'
import { getCameras } from '../services/cameraService'
import { DEMO } from '../services/api'

export default function Dashboard() {
  const navigate = useNavigate()

  const summary = useApi(getSummary, [], 30000)
  const hourly = useApi(getHourly, [], 60000)
  const cameras = useApi(getCameras, [], 15000)
  const events = useApi(getRecentEvents, [], 30000)
  const workTime = useApi(getWorkstationTime, [], 60000)
  const today = useApi(getTodayEvents, [], 60000)
  const staff = useApi(() => getEmployees(isoDay()), [])
  const pendingReviewCount =
  today.data?.filter(
    (event) =>
      ['Typing', 'Writing', 'Reading_Documents'].includes(event.activity) &&
      event.review_status === 'unreviewed'
  ).length ?? 0
  const live = useLiveFeed((m) => {
    if (m.type === 'activity') {
      events.reload()
      today.reload()
    }
  })

  return (
    <>
      <PageHeader title="Dashboard" note="Office activity today">
        {!DEMO && (
          <Status tone={live ? 'good' : 'warn'}>
            {live ? 'Live updates on' : 'Live updates reconnecting'}
          </Status>
        )}
      </PageHeader>

      <Async state={summary}>
        {(s) => (
          <div className="panel flex flex-wrap divide-line !border-gold/50 lg:divide-x">
            <KPICard
              label="Total employees"
              value={s.total_employees}
              icon={Users}
            />

            <KPICard
              label="Present today"
              value={s.present_today}
              icon={UserCheck}
            />

            <KPICard
              label="Active cameras"
              value={s.active_cameras}
              icon={Cctv}
            />

            <KPICard
              label="Needs Review"
              value={pendingReviewCount}
              icon={Activity}
              onClick={() => navigate('/reviews')}
            />
          </div>
        )}
      </Async>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel
          title="Workstation time today (8 hour day)"
          className="xl:col-span-3"
        >
          <Async state={workTime} empty="No time recorded today.">
            {(w) => <WorkstationTimeList people={w} />}
          </Async>
        </Panel>

        <Panel
          title="Activity by person today"
          className="xl:col-span-3"
        >
          <Async state={today} empty="No activity observed today.">
            {(e) => (
              <PersonTimeline
                events={e}
                employees={staff.data ?? []}
              />
            )}
          </Async>
        </Panel>



        <Panel title="Camera status" className="xl:col-span-3">
          <Async state={cameras} empty="No cameras are registered.">
            {(c) => <CameraStatus cameras={c} />}
          </Async>
        </Panel>

        <Panel title="Recent activity" className="xl:col-span-3">
          <Async state={events} empty="No activity events yet.">
            {(e) => (
              <RecentEvents
                events={e}
                onReviewed={() => {
                  events.reload()
                  today.reload()
                }}
              />
            )}
          </Async>
        </Panel>
      </div>
    </>
  )
}
