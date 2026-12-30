const pad = (n: number) => String(n).padStart(2, '0')
export const isoDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return isoDay(d) }
export const fmtTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Not recorded'
export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
export const fmtDuration = (m: number | null) => (m === null ? 'Not recorded' : `${Math.floor(m / 60)}h ${pad(m % 60)}m`)
export const fmtConfidence = (c: number | null) => (c === null ? 'Not available' : `${Math.round(c * 100)}%`)
