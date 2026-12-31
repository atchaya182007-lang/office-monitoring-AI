export type ActivityLabel =
  | 'Typing' | 'Scrolling_Phone' | 'Group_Discussion' | 'Sitting'
  | 'Standing' | 'Walking' | 'Reading_Documents' | 'Writing'
  | 'eating' | 'Phone_Call' | 'Presentation' | 'unknown'

export type ReviewStatus = 'unreviewed' | 'confirmed' | 'rejected'
export type CameraState = 'online' | 'offline' | 'interrupted'
export type AttendanceStatus = 'present' | 'not_recorded' | 'checked_out'

export interface ActivityEvent {
  id: string
  person_id: string          // pseudonymous, e.g. PERSON_001
  employee_id?: string
  department?: string
  activity: ActivityLabel
  timestamp: string          // ISO 8601
  camera_id: string
  camera_name: string
  zone: string
  confidence: number | null  // 0..1
  review_status: ReviewStatus
}

export interface DashboardSummary {
  total_employees: number
  present_today: number
  active_cameras: number
  activity_events: number
}

export interface HourlyBucket {
  hour: string
  counts: Partial<Record<ActivityLabel, number>>
}

export interface Detection {
  track_id: string
  activity: ActivityLabel
  confidence: number | null
  box: { x: number; y: number; w: number; h: number } // fractions of the frame, 0..1
}

export interface Camera {
  id: string
  name: string
  zone: string
  status: CameraState
  last_updated: string
  stream_url?: string | null  // MJPEG or snapshot URL
  detections?: Detection[]
}

export interface Employee {
  employee_id: string
  name: string
  department: string
  attendance_status: AttendanceStatus
  check_in: string | null
  check_out: string | null
  current_activity: ActivityLabel | null
}

export interface AttendanceDay {
  date: string
  check_in: string | null
  check_out: string | null
  presence_minutes: number | null
}

export interface CoverageGap {
  kind: 'missing_coverage' | 'tracking_interrupted'
  start: string
  end: string | null
  note: string
}

export interface EmployeeDetail {
  employee: Employee
  attendance: AttendanceDay[]
  events: ActivityEvent[]
  gaps: CoverageGap[]
}

export interface ReportFilterValues {
  type: string
  from: string
  to: string
  department: string
  employee_id: string
  camera_id: string
  zone: string
  activity: string

}

export type LiveMessage =
  | { type: 'activity'; data: ActivityEvent }
  | { type: 'detections'; camera_id: string; data: Detection[] }

export interface WorkstationTime {
  employee_id: string
  name: string
  workstation_minutes: number  // Typing + Writing + Reading_Documents
  idle_minutes: number
  other_minutes: number        // every other label; idle_minutes = Sitting
}

export interface Task {
  id: string
  title: string
  date: string     // YYYY-MM-DD
  done: boolean
}
