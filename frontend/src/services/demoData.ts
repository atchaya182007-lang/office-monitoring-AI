// Sample records used only by `npm run demo`. Never loaded as real data.
import type { ActivityEvent, ActivityLabel, Camera, Employee, EmployeeDetail } from '../types'
import { ACTIVITY_KEYS } from '../utils/activity'
import { daysAgo } from '../utils/format'

const at = (day: number, h: number, m: number) => new Date(`${daysAgo(day)}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`).toISOString()
const depts = ['Engineering', 'Design', 'Operations']
const names = ['Sample Employee A', 'Sample Employee B', 'Sample Employee C', 'Sample Employee D', 'Sample Employee E', 'Sample Employee F']

export const employees: Employee[] = names.map((name, i) => ({
  employee_id: `EMP-00${i + 1}`, name, department: depts[i % 3],
  attendance_status: i === 5 ? 'not_recorded' : i === 4 ? 'checked_out' : 'present',
  check_in: i === 5 ? null : at(0, 9, 4 + i * 6),
  check_out: i === 4 ? at(0, 16, 30) : null,
  current_activity: i === 5 ? null : ACTIVITY_KEYS[i % ACTIVITY_KEYS.length],
}))

export const cameras: Camera[] = [
  { id: 'cam1', name: 'Camera 01', zone: 'Open workspace', status: 'online', last_updated: new Date().toISOString(), detections: [
    { track_id: 'PERSON_001', activity: 'Typing', confidence: 0.93, box: { x: 0.12, y: 0.3, w: 0.2, h: 0.55 } },
    { track_id: 'PERSON_002', activity: 'unknown', confidence: 0.41, box: { x: 0.58, y: 0.22, w: 0.18, h: 0.62 } }] },
  { id: 'cam2', name: 'Camera 02', zone: 'Meeting area', status: 'online', last_updated: new Date().toISOString(), detections: [
    { track_id: 'PERSON_003', activity: 'Group_Discussion', confidence: 0.78, box: { x: 0.38, y: 0.25, w: 0.22, h: 0.6 } }] },
  { id: 'cam3', name: 'Camera 03', zone: 'Entrance', status: 'interrupted', last_updated: at(0, 11, 2) },
  { id: 'cam4', name: 'Camera 04', zone: 'Pantry corridor', status: 'offline', last_updated: at(0, 9, 40) },
]

const pattern: ActivityLabel[] = ['Typing', 'Typing', 'Scrolling_Phone', 'Group_Discussion', 'Sitting', 'Standing', 'Typing', 'Walking', 'Reading_Documents', 'Writing', 'eating', 'Phone_Call', 'Presentation', 'unknown']
export const events: ActivityEvent[] = []
for (let day = 0; day < 7; day++) {
  for (let h = 9; h <= 17; h++) {
    for (let i = 0; i < 5; i++) {
      if ((day + h + i) % 3 === 0) continue
      const activity = pattern[(day * 2 + h * 5 + i * 7) % pattern.length]
      const cam = cameras[(h + i) % 2]
      events.push({
        id: `${day}-${h}-${i}`, person_id: `PERSON_00${i + 1}`, employee_id: employees[i].employee_id,
        department: employees[i].department, activity, timestamp: at(day, h, (i * 11 + day) % 60),
        camera_id: cam.id, camera_name: cam.name, zone: cam.zone,
        confidence: activity === 'unknown' ? 0.34 : 0.55 + ((h * 7 + i * 13 + day) % 42) / 100,
        review_status: 'unreviewed',
      })
    }
  }
}
events.sort((a, b) => b.timestamp.localeCompare(a.timestamp))

export function employeeDetail(id: string, from: string, to: string): EmployeeDetail {
  const employee = employees.find((e) => e.employee_id === id)
  if (!employee) throw new Error('Employee not found')
  const i = employees.indexOf(employee)
  return {
    employee,
    attendance: [6, 5, 4, 3, 2, 1, 0].map((d) => ({ date: daysAgo(d), check_in: at(d, 9, 5 + i), check_out: d ? at(d, 17, 20 + i) : null, presence_minutes: d ? 495 : null }))
      .filter((a) => a.date >= from && a.date <= to),
    events: events.filter((e) => e.employee_id === id && inRange(e, from, to)),
    gaps: [{ kind: 'missing_coverage', start: at(0, 11, 2), end: null, note: 'Camera 03 connection interrupted at the entrance' }],
  }
}

export const inRange = (e: ActivityEvent, from: string, to: string) => {
  const d = new Date(e.timestamp)
  return d >= new Date(`${from}T00:00:00`) && d <= new Date(`${to}T23:59:59.999`)
}

export const workstationTime = [[390, 35, 40], [345, 50, 55], [300, 40, 80], [410, 20, 30], [270, 30, 75], [0, 0, 0]]
  .map(([workstation_minutes, idle_minutes, other_minutes], i) => ({
    employee_id: employees[i].employee_id, name: employees[i].name, workstation_minutes, idle_minutes, other_minutes,
  }))
