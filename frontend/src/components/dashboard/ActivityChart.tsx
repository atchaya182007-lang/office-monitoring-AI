import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { HourlyBucket } from '../../types'
import { ACTIVITIES, ACTIVITY_KEYS } from '../../utils/activity'

export const tooltipProps = {
  contentStyle: { background: '#0a0907', border: '1px solid #d4af37', borderRadius: 4, fontSize: 12 },
  labelStyle: { color: '#eadba6' }, itemStyle: { color: '#f4eedd' }, cursor: { fill: 'rgba(212,175,55,0.08)' },
}
const axis = { stroke: '#a79c80', fontSize: 12, tickLine: false }
const grid = <CartesianGrid stroke="#3a3120" vertical={false} />
const flat = (data: HourlyBucket[]) => data.map((b) => ({ hour: b.hour, total: Object.values(b.counts).reduce((a, c) => a + (c ?? 0), 0), ...b.counts }))

const Box = ({ children }: { children: React.ReactElement }) => <div className="h-72"><ResponsiveContainer>{children}</ResponsiveContainer></div>

/** Stacked activity counts over time */
export function StackedActivity({ data }: { data: HourlyBucket[] }) {
  return (
    <Box>
      <BarChart data={flat(data)}>
        {grid}<XAxis dataKey="hour" {...axis} /><YAxis allowDecimals={false} width={32} {...axis} /><Tooltip {...tooltipProps} /><Legend wrapperStyle={{ fontSize: 12 }} />
        {ACTIVITY_KEYS.map((k) => <Bar key={k} dataKey={k} name={ACTIVITIES[k].label} stackId="a" fill={ACTIVITIES[k].color} />)}
      </BarChart>
    </Box>
  )
}

export function TotalTrend({ data }: { data: HourlyBucket[] }) {
  return (
    <Box>
      <AreaChart data={flat(data)}>
        <defs><linearGradient id="gold-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d4af37" stopOpacity={0.45} /><stop offset="1" stopColor="#d4af37" stopOpacity={0} /></linearGradient></defs>
        {grid}<XAxis dataKey="hour" {...axis} /><YAxis allowDecimals={false} width={32} {...axis} /><Tooltip {...tooltipProps} />
        <Area type="monotone" dataKey="total" name="Events" stroke="#d4af37" strokeWidth={2} fill="url(#gold-fill)" animationDuration={1400} />
      </AreaChart>
    </Box>
  )
}

export function InteractionLine({ data }: { data: HourlyBucket[] }) {
  return (
    <Box>
      <LineChart data={flat(data).map((d) => ({ ...d, Typing: d.Typing ?? 0 }))}>
        {grid}<XAxis dataKey="hour" {...axis} /><YAxis allowDecimals={false} width={32} {...axis} /><Tooltip {...tooltipProps} />
        <Line type="monotone" dataKey="Typing" name="Typing" stroke="#c2703d" strokeWidth={2.5} dot={{ r: 3 }} animationDuration={1400} />
      </LineChart>
    </Box>
  )
}

export function Distribution({ data }: { data: { name: string; value: number; color: string }[] }) {
  return (
    <Box>
      <PieChart>
        <Pie data={data.filter((d) => d.value > 0)} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="80%" stroke="#14110c" strokeWidth={2} animationDuration={1200}>
          {data.filter((d) => d.value > 0).map((d) => <Cell key={d.name} fill={d.color} />)}
        </Pie>
        <Tooltip {...tooltipProps} /><Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </Box>
  )
}

/** Weekly activity duration in hours */
export function WeeklyDuration({
  data,
}: {
  data: ({ week: string } & Record<string, string | number>)[]
}) {
  return (
    <Box>
      <BarChart data={data}>
        {grid}
        <XAxis dataKey="week" {...axis} />
        <YAxis unit="h" {...axis} />
        <Tooltip
          {...tooltipProps}
          formatter={(value, name) => [
            `${Number(value).toFixed(2)} hours`,
            name,
          ]}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {ACTIVITY_KEYS.map((k) => (
          <Bar
            key={k}
            dataKey={k}
            name={ACTIVITIES[k].label}
            stackId="duration"
            fill={ACTIVITIES[k].color}
          />
        ))}
      </BarChart>
    </Box>
  )
}