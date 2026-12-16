import { useEffect, useRef } from 'react'
import { useDelegatedClick } from '../hooks/useDomClick.js'

const TOAST_DURATION_MS = 4200
const MAX_VISIBLE_TOASTS = 5

export default function AchievementToastStack({ toasts, onDismissToast }) {
  const visibleToasts = toasts.slice(0, MAX_VISIBLE_TOASTS)
  const visibleKey = visibleToasts.map((t) => t.toastId).join('|')
  const timersMapRef = useRef(new Map())
  const onDismissRef = useRef(onDismissToast)

  useEffect(() => {
    onDismissRef.current = onDismissToast
  }, [onDismissToast])

  useEffect(() => {
    const activeIds = new Set(
      visibleKey ? visibleKey.split('|').filter(Boolean) : []
    )

    for (const [id, timerId] of timersMapRef.current.entries()) {
      if (!activeIds.has(id)) {
        window.clearTimeout(timerId)
        timersMapRef.current.delete(id)
      }
    }

    for (const id of activeIds) {
      if (!timersMapRef.current.has(id)) {
        const timerId = window.setTimeout(() => {
          timersMapRef.current.delete(id)
          onDismissRef.current(id)
        }, TOAST_DURATION_MS)
        timersMapRef.current.set(id, timerId)
      }
    }
  }, [visibleKey])

  useEffect(() => {
    const map = timersMapRef.current
    return () => {
      for (const timerId of map.values()) {
        window.clearTimeout(timerId)
      }
      map.clear()
    }
  }, [])

  const stackRef = useDelegatedClick('[data-toast-id]', (target) => {
    const toastId = target.getAttribute('data-toast-id')
    if (toastId) {
      onDismissToast(toastId)
    }
  })

  if (visibleToasts.length === 0) return null

  return (
    <div
      className="achievement-toast-stack"
      ref={stackRef}
      aria-live="polite"
      aria-atomic="false"
    >
      {visibleToasts.map((toast) => (
        <div
          key={toast.toastId}
          data-toast-id={toast.toastId}
          className="achievement-toast"
          role="status"
          aria-label={`Achievement unlocked: ${toast.title}. ${toast.description}`}
        >
          <div className="achievement-toast-main">
            <div className="achievement-toast-badge" aria-hidden="true">
              <span className="ms-icon">{toast.icon || 'trophy'}</span>
            </div>

            <div className="achievement-toast-copy">
              <h3 className="achievement-toast-title">{toast.title}</h3>
              <p className="achievement-toast-desc">{toast.description}</p>
            </div>

            <button
              type="button"
              data-toast-id={toast.toastId}
              className="achievement-toast-close"
              aria-label="Dismiss notification"
              title="Dismiss"
            >
              <span className="ms-icon" aria-hidden="true">
                close
              </span>
            </button>
          </div>
          <div className="achievement-toast-timer" aria-hidden="true" />
        </div>
      ))}
    </div>
  )
}
