
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import type { ActivityEvent } from '../types'
import {
  durationByActivity,
  formatDuration,
} from '../utils/activity'
import { Empty, Panel } from './common/ui'

export default function ActivityDurationChart({
  events,
}: {
  events: ActivityEvent[]
}) {
  const data = durationByActivity(events).filter(
    (item) => item.seconds > 0
  )

  return (
    <Panel title="Activity duration">
      {!data.length ? (
        <Empty text="No activity duration available" />
      ) : (
        <>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                layout="vertical"
                margin={{ left: 10, right: 25 }}
              >
                <XAxis
                  type="number"
                  tickFormatter={(value) => formatDuration(value)}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={145}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip
                  formatter={(value) => formatDuration(Number(value))}
                />
                <Bar
                  dataKey="seconds"
                  name="Duration"
                  fill="#d4af37"
                  radius={[0, 5, 5, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <p className="mt-2 text-xs text-muted">
            Estimated duration based on consecutive activity observations.
            Actual session duration requires backend timestamps.
          </p>
        </>
      )}
    </Panel>
  )
}
