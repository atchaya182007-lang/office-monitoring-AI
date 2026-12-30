import { useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { Plus } from 'lucide-react'
import { useApi } from '../../hooks/useApi'
import { addTask, getTasks, setTaskDone } from '../../services/taskService'
import { isoDay } from '../../utils/format'
import { Async, Panel } from '../common/ui'

export default function WorkDone({ employeeId, from, to }: { employeeId: string; from: string; to: string }) {
  const tasks = useApi(() => getTasks(employeeId, from, to), [employeeId, from, to])
  const [title, setTitle] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const today = isoDay()
  const canAdd = today >= from && today <= to // a task added today must be visible in the range

  const save = async (work: () => Promise<void>) => {
    setSaving(true)
    try { await work(); setError(''); await tasks.reload(); return true }
    catch { setError('The task wasn’t saved. Try again.'); return false }
    finally { setSaving(false) }
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const text = title.trim()
    if (text && await save(() => addTask(employeeId, text, today))) setTitle('')
  }
  const done = tasks.data?.filter((t) => t.done).length ?? 0
  const total = tasks.data?.length ?? 0

  return (
    <Panel title="Work done" className="xl:col-span-3" action={total > 0 && <span className="font-display text-2xl text-champagne">{done} of {total} tasks</span>}>
      {total > 0 && (
        <div className="mb-3 h-2 overflow-hidden rounded-sm bg-ink">
          <motion.div className="h-full bg-gold" initial={{ width: 0 }} animate={{ width: `${(done / total) * 100}%` }} />
        </div>
      )}
      <form onSubmit={submit} className="mb-3 flex flex-wrap gap-2">
        <input className="field min-w-60 flex-1" aria-label="New task" placeholder="Add a task for today" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} disabled={!canAdd} />
        <button className="btn" disabled={!canAdd || saving || !title.trim()}><Plus size={15} />Add task</button>
      </form>
      {!canAdd && <p className="mb-3 text-sm text-muted">Include today in the date range to add a task.</p>}
      {error && <p role="alert" className="mb-3 text-sm text-bad">{error}</p>}
      <Async state={tasks} empty="No tasks in this date range.">{(list) => (
        <ul className="divide-y divide-line">
          {list.map((t) => (
            <li key={t.id}>
              <label className="flex cursor-pointer items-center gap-3 py-2 text-sm">
                <input type="checkbox" className="size-4 accent-gold" checked={t.done} disabled={saving} onChange={(e) => save(() => setTaskDone(employeeId, t.id, e.target.checked))} />
                <span className={`flex-1 ${t.done ? 'text-muted line-through' : ''}`}>{t.title}</span>
                <span className="text-xs text-muted">{t.date}</span>
              </label>
            </li>
          ))}
        </ul>
      )}</Async>
    </Panel>
  )
}
