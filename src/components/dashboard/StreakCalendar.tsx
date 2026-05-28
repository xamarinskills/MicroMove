import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, ROUTES } from '../../lib/api'
import type { StreakCalendarData } from '../../types/dashboard.types'

interface Props {
  currentMonth: string
  completedDates: string[]
  streakData: StreakCalendarData | null
}

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

function getDaysInMonth(yearMonth: string) {
  const [y, m] = yearMonth.split('-').map(Number)
  const count = new Date(y, m, 0).getDate()
  // Monday=0 offset
  const firstDow = (new Date(y, m - 1, 1).getDay() + 6) % 7
  return { count, firstDow, year: y, month: m }
}

export default function StreakCalendar({ currentMonth, completedDates, streakData }: Props) {
  const todayStr = new Date().toISOString().slice(0, 10)
  const [navMonth, setNavMonth] = useState<string | null>(null)

  const activeYearMonth = navMonth ?? streakData?.year_month ?? todayStr.slice(0, 7)

  const navQuery = useQuery<StreakCalendarData>({
    queryKey: ['streak-calendar', activeYearMonth],
    queryFn: () => api.get(`${ROUTES.DASH.calendar}?month=${activeYearMonth}`),
    enabled: !!navMonth,
    staleTime: 60_000,
  })

  const activeDates   = navMonth ? (navQuery.data?.completed_dates ?? []) : completedDates
  const activeMonth   = navMonth ? (navQuery.data?.current_month ?? currentMonth) : currentMonth
  const activeBest    = navMonth ? (navQuery.data?.best_streak ?? streakData?.best_streak ?? 0) : (streakData?.best_streak ?? 0)
  const activeDone    = navMonth ? (navQuery.data?.completed_count ?? 0) : (streakData?.completed_count ?? 0)
  const activeTotal   = navMonth ? (navQuery.data?.total_days ?? 0) : (streakData?.total_days ?? 0)

  const { count, firstDow, year, month } = getDaysInMonth(activeYearMonth)

  const prev = () => {
    const d = new Date(Number(activeYearMonth.split('-')[0]), Number(activeYearMonth.split('-')[1]) - 2, 1)
    setNavMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  const next = () => {
    const d = new Date(Number(activeYearMonth.split('-')[0]), Number(activeYearMonth.split('-')[1]), 1)
    setNavMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }

  const days: { dateStr: string; type: 'done' | 'today' | 'future' | 'empty' }[] = [
    ...Array(firstDow).fill(null).map(() => ({ dateStr: '', type: 'empty' as const })),
    ...Array.from({ length: count }, (_, i) => {
      const day = i + 1
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      const type: 'done' | 'today' | 'future' | 'empty' =
        dateStr === todayStr ? 'today' :
        dateStr > todayStr  ? 'future' :
        activeDates.includes(dateStr) ? 'done' : 'empty'
      return { dateStr, type }
    }),
  ]

  return (
    <div className="streak-section">
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={prev} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: '1rem' }}>←</button>
            {activeMonth} Streak
            <button onClick={next} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: '1rem' }}>→</button>
          </div>
          <div className="card-sub">{activeDone}/{activeTotal} days complete</div>
        </div>
        <div className="streak-best">🔥 Best: {activeBest}d</div>
      </div>

      <div className="streak-calendar">
        {DAY_LABELS.map((d, i) => <div className="streak-day-label" key={i}>{d}</div>)}
        {days.map(({ dateStr, type }, i) => {
          let cls = 'streak-day'
          if (type === 'done')   cls += ' done'
          if (type === 'today')  cls += ' today-streak done'
          if (type === 'future') cls += ' future'
          return <div className={cls} key={i} title={dateStr} />
        })}
      </div>
    </div>
  )
}
