import { useEffect, useRef, useState } from 'react'
import { DEMO, WS_URL } from '../services/api'
import type { LiveMessage } from '../types'

export function useLiveFeed(onMessage: (m: LiveMessage) => void) {
  const [connected, setConnected] = useState(false)
  const handler = useRef(onMessage)
  handler.current = onMessage

  useEffect(() => {
    if (DEMO) return
    let ws: WebSocket, timer: number, closed = false
    const open = () => {
      ws = new WebSocket(WS_URL)
      ws.onopen = () => setConnected(true)
      ws.onmessage = (ev) => { try { handler.current(JSON.parse(ev.data)) } catch { /* skip malformed message */ } }
      ws.onclose = () => { setConnected(false); if (!closed) timer = window.setTimeout(open, 3000) }
    }
    open()
    return () => { closed = true; clearTimeout(timer); ws.close() }
  }, [])

  return connected
}
