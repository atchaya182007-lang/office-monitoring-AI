
import { useState } from 'react'
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import type { ActivityEvent } from '../types'
import { formatDuration, screenTime } from '../utils/activity'
import { Empty, Panel } from './common/ui'

export default function ScreenTimeChart({
  events,
}: {
  events: ActivityEvent[]
}) {
  const [mode, setMode] = useState<'day' | 'week'>('day')

  const data = screenTime(events, mode)

  return (
    <Panel title="Screen time">
      <div className="mb-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setMode('day')}
          className={`rounded-md px-3 py-1.5 text-xs transition ${
            mode === 'day'
              ? 'bg-gold text-black'
              : 'border border-line text-muted hover:text-champagne'
          }`}
        >
          Per day
        </button>

        <button
          type="button"
          onClick={() => setMode('week')}
          className={`rounded-md px-3 py-1.5 text-xs transition ${
            mode === 'week'
              ? 'bg-gold text-black'
              : 'border border-line text-muted hover:text-champagne'
          }`}
        >
          Per week
        </button>
      </div>

      {events.length === 0 ? (
        <Empty text="No screen time data available." />
      ) : (
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, bottom: 5 }}>
              <XAxis
                dataKey="label"
                stroke="#a79c80"
                fontSize={10}
                interval={0}
              />

              <YAxis
                stroke="#a79c80"
                tickFormatter={(value) => formatDuration(Number(value))}
                fontSize={11}
                width={55}
              />

              <Tooltip
                cursor={{ fill: '#ffffff10' }}
                contentStyle={{
                  background: '#14100b',
                  border: '1px solid #8c6d2f',
                  borderRadius: 8,
                }}
                formatter={(value) => [
                  formatDuration(Number(value)),
                  'Screen time',
                ]}
              />

              <Bar
                dataKey="seconds"
                name="Screen time"
                fill="#d4af37"
                radius={[5, 5, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="mt-3 text-xs text-muted">
        Includes seated workstation and workstation interaction.
      </p>
    </Panel>
  )
}
