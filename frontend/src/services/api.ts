import axios from 'axios'

export const DEMO = import.meta.env.VITE_DEMO === 'true'
export const API_URL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:8000'
).replace(/\/$/, '') + '/api'
export const api = axios.create({ baseURL: API_URL, timeout: 10000 })
export const WS_URL = import.meta.env.VITE_WS_URL ?? 'ws://localhost:8000/ws/activities'
// Set this token from your login flow; the backend must enforce access control
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('access_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export const get = async <T,>(url: string, params?: object): Promise<T> => (await api.get<T>(url, { params })).data
export const checkHealth = () => (DEMO ? Promise.resolve({}) : get<object>('/health'))
