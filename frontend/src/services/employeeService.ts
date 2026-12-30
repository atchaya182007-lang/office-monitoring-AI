import { DEMO, get } from './api'
import type { Employee, EmployeeDetail } from '../types'

export const getEmployees = async (date: string): Promise<Employee[]> =>
  DEMO ? (await import('./demoData')).employees : get('/employees', { date })

export const getEmployeeDetail = async (id: string, from: string, to: string): Promise<EmployeeDetail> =>
  DEMO ? (await import('./demoData')).employeeDetail(id, from, to) : get(`/employees/${encodeURIComponent(id)}`, { from, to })
