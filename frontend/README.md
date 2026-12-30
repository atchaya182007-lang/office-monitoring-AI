# Office Monitoring AI: frontend

React, TypeScript, Vite, Tailwind, Recharts, Motion. Black and gold theme.

## Run
    npm install
    npm run demo      # sample data, clearly marked, no backend needed
    cp .env.example .env
    npm run dev       # real data from FastAPI
    npm run build     # type-check and production build

## API contract the frontend expects
Field shapes are in `src/types/index.ts`. Change `src/services/` if your backend differs.

| Method and path | Returns |
|---|---|
| GET /health | any 2xx |
| GET /dashboard/summary | DashboardSummary |
| GET /dashboard/analytics?date= | HourlyBucket[] |
| GET /dashboard/workstation-time?date= | WorkstationTime[] (minutes per employee) |
| GET /activities?limit= | ActivityEvent[] (newest first) |
| PATCH /activities/{id}/review `{review_status}` | 2xx |
| GET /employees?date= | Employee[] |
| GET /employees/{id}?from=&to= | EmployeeDetail (attendance oldest first, events newest first) |
| GET /employees/{id}/tasks?from=&to= | Task[] |
| POST /employees/{id}/tasks `{title, date}` | 2xx |
| PATCH /employees/{id}/tasks/{task_id} `{done}` | 2xx |
| GET /cameras | Camera[] |
| GET /reports?type=&from=&to=&department=&employee_id=&camera_id=&zone=&activity= | ActivityEvent[] |
| WS /ws/activities | LiveMessage (activity or detections) |

Dates are YYYY-MM-DD, timestamps ISO 8601 with offset. FastAPI needs CORS for http://localhost:5173.
`stream_url` must be an MJPEG (or image) URL the browser can open.

## Not included
- Login. A token in `sessionStorage.access_token` is sent with API calls; the backend must enforce access.
  The WebSocket and camera streams do not send it, so protect them on the server (cookie or short-lived ticket).
- Attendance is read from the employee endpoints; there is no separate Attendance call.
- Notifications panel has no data source yet.
