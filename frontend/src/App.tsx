
import { lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import MainLayout from './components/layout/MainLayout'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Employees = lazy(() => import('./pages/Employees'))
const EmployeeDetails = lazy(() => import('./pages/EmployeeDetails'))
const LiveCameras = lazy(() => import('./pages/LiveCameras'))
const Reports = lazy(() => import('./pages/Reports'))
const ReviewQueue = lazy(() => import('./pages/ReviewQueue'))

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="employees" element={<Employees />} />
            <Route path="employees/:id" element={<EmployeeDetails />} />
            <Route path="cameras" element={<LiveCameras />} />
            <Route path="reports" element={<Reports />} />
            <Route path="reviews" element={<ReviewQueue />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  )
}
