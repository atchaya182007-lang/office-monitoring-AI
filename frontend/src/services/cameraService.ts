import { API_URL, DEMO, get } from './api'
import type { Camera } from '../types'

export const getCameras = async (): Promise<Camera[]> =>
  DEMO ? (await import('./demoData')).cameras : get('/cameras')

export const streamSrc = (url: string) => new URL(url, API_URL).toString()
