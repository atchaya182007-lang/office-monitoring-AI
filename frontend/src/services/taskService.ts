import { api, DEMO, get } from './api'
import type { Task } from '../types'
import { daysAgo } from '../utils/format'

// Demo tasks live in memory only and reset on refresh
const demoTasks = new Map<string, Task[]>()
const demoList = (id: string) => {
  if (!demoTasks.has(id)) demoTasks.set(id, ['Sample task: fix login bug', 'Sample task: write API docs', 'Sample task: review pull request']
    .map((title, i) => ({ id: `${id}-${i}`, title, date: daysAgo(i), done: i > 0 })))
  return demoTasks.get(id)!
}
const url = (id: string) => `/employees/${encodeURIComponent(id)}/tasks`

export const getTasks = async (id: string, from: string, to: string): Promise<Task[]> =>
  DEMO ? demoList(id).filter((t) => t.date >= from && t.date <= to) : get(url(id), { from, to })

export const addTask = async (id: string, title: string, date: string) => {
  if (DEMO) { demoList(id).unshift({ id: `${id}-${Date.now()}`, title, date, done: false }); return }
  await api.post(url(id), { title, date })
}

export const setTaskDone = async (id: string, taskId: string, done: boolean) => {
  if (DEMO) { const t = demoList(id).find((x) => x.id === taskId); if (t) t.done = done; return }
  await api.patch(`${url(id)}/${encodeURIComponent(taskId)}`, { done })
}
