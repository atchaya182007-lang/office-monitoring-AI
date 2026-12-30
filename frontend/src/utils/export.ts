import type { ActivityEvent } from '../types'
import { activityLabel } from './activity'
import { fmtConfidence, fmtDateTime } from './format'

const HEAD = ['Person ID', 'Activity', 'Time', 'Camera', 'Zone', 'Confidence', 'Review status']
const rows = (events: ActivityEvent[]) => events.map((e) => [
  e.person_id, activityLabel(e.activity), fmtDateTime(e.timestamp),
  e.camera_name, e.zone, fmtConfidence(e.confidence), e.review_status,
])

// Cells starting with = + - @ are prefixed so spreadsheets never run them as formulas
const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`

export function exportCSV(events: ActivityEvent[], filename: string) {
  const text = [HEAD, ...rows(events)].map((r) => r.map(cell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${filename}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export async function exportPDF(events: ActivityEvent[], title: string, subtitle: string, filename: string) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ orientation: 'landscape' })
  doc.setFontSize(16); doc.text(title, 14, 16)
  doc.setFontSize(10); doc.text(subtitle, 14, 23)
  doc.text('Activity observations only. They are not productivity judgements.', 14, 29)
  autoTable(doc, { head: [HEAD], body: rows(events), startY: 34, headStyles: { fillColor: [20, 17, 12], textColor: [234, 219, 166] }, styles: { fontSize: 9 } })
  doc.save(`${filename}.pdf`)
}
