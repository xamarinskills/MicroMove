import { useEffect, useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api, ROUTES } from '../../lib/api'
import { inv } from '../../lib/queryClient'
import type { PainTrackerEntry } from '../../types/dashboard.types'

interface Props { entries: PainTrackerEntry[]; isBasicPlus: boolean }

export default function PainTracker({ entries, isBasicPlus }: Props) {
  const barRefs = useRef<(HTMLDivElement | null)[]>([])
  const [showModal, setShowModal] = useState(false)
  const [sliderVal, setSliderVal] = useState(5)
  const [notes, setNotes] = useState('')

  useEffect(() => {
    const id = setTimeout(() => {
      barRefs.current.forEach((el) => {
        if (!el) return
        const w = el.dataset.width
        el.style.width = '0'
        requestAnimationFrame(() => {
          el.style.transition = 'width 1.6s cubic-bezier(0.4,0,0.2,1)'
          el.style.width = `${w}%`
        })
      })
    }, 400)
    return () => clearTimeout(id)
  }, [entries])

  const { mutate: logPain, isPending } = useMutation({
    mutationFn: () => api.post(ROUTES.DASH.painScore, { value: sliderVal, notes }),
    onSuccess: () => { inv.dashboard(); setShowModal(false); setNotes('') },
  })

  return (
    <div className="log-card" style={{ position: 'relative', overflow: 'hidden' }}>
      {!isBasicPlus && (
        <div style={{
          position: 'absolute', inset: 0, zIndex: 10,
          backdropFilter: 'blur(6px)', background: 'rgba(7,8,13,0.5)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12,
        }}>
          <span style={{ fontSize: '1.5rem' }}>💊</span>
          <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Pain Tracker</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>Basic plan required</div>
          <a href="/settings?tab=billing" className="live-btn" style={{ textDecoration: 'none' }}>Upgrade →</a>
        </div>
      )}

      <div className="card-header">
        <div>
          <div className="card-title">Pain Tracker</div>
          <div className="card-sub">Your focus areas · Before vs Now</div>
        </div>
        <button className="tab-btn" onClick={() => setShowModal(true)}>Log Pain</button>
      </div>

      <div className="pain-tracker-list">
        {entries.length === 0 && (
          <div style={{ color: 'var(--muted)', fontSize: '0.85rem', padding: '16px 0' }}>
            No pain areas tracked yet.
          </div>
        )}
        {entries.map((item, i) => (
          <div className="pain-item" key={item.id}>
            <div className="pain-row">
              <div className="pain-name">{item.icon} {item.name}</div>
              <div className="pain-score-wrap">
                <span className="pain-before">{item.score_before.toFixed(1)}</span>
                <span className="pain-after">{item.score_now.toFixed(1)} ↓</span>
              </div>
            </div>
            <div className="pain-prog-bg">
              <div
                className={`pain-prog-fill ${item.trend}`}
                ref={el => { barRefs.current[i] = el }}
                data-width={item.reduction_pct}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Log Pain Modal */}
      {showModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 100,
          background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{
            background: 'var(--card)', border: '1px solid var(--border)',
            borderRadius: 20, padding: 32, width: 360, display: 'flex', flexDirection: 'column', gap: 16,
          }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem' }}>Log Pain Score</div>
            <div>
              <div style={{ marginBottom: 8, fontSize: '0.85rem', color: 'var(--muted)' }}>
                Current pain level: <strong style={{ color: 'var(--accent)' }}>{sliderVal}/10</strong>
              </div>
              <input
                type="range" min={0} max={10} step={0.5} value={sliderVal}
                onChange={e => setSliderVal(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent)' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--muted)' }}>
                <span>No pain</span><span>Severe</span>
              </div>
            </div>
            <textarea
              placeholder="Optional notes…"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
              style={{
                background: 'var(--surface)', border: '1px solid var(--border)',
                borderRadius: 10, padding: '10px 12px', color: 'var(--text)',
                fontFamily: 'var(--font-body)', fontSize: '0.85rem', resize: 'none', width: '100%',
              }}
            />
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="tb-btn" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="live-btn" onClick={() => logPain()} disabled={isPending}>
                {isPending ? 'Saving…' : 'Save Score'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
