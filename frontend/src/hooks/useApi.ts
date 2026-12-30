import { useCallback, useEffect, useRef, useState } from 'react'

export function useApi<T>(fn: () => Promise<T>, deps: unknown[], refreshMs?: number) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState<string>()
  const [loading, setLoading] = useState(true)
  const latest = useRef(0) // ignore responses from older requests

  const load = useCallback(async (quiet = false) => {
    const id = ++latest.current
    if (!quiet) { setLoading(true); setData(undefined) }
    try {
      const result = await fn()
      if (id === latest.current) { setData(result); setError(undefined) }
    } catch (e) {
      if (id === latest.current) setError(e instanceof Error ? e.message : 'Request failed')
    } finally {
      if (id === latest.current) setLoading(false)
    }
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load()
    if (!refreshMs) return
    const t = setInterval(() => load(true), refreshMs)
    return () => clearInterval(t)
  }, [load, refreshMs])

  return { data, error, loading, reload: () => load(true) }
}
