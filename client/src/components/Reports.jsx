import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'

const PERIODS = [
  { value: 'day', label: 'Today' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
]

function Stat({ icon, value, label }) {
  return (
    <div className="stat">
      <span className="stat__icon" aria-hidden="true">{icon}</span>
      <strong className="stat__value">{value}</strong>
      <span className="stat__label">{label}</span>
    </div>
  )
}

function Bars({ series }) {
  const max = Math.max(1, ...series.map((d) => Math.max(d.done, d.goal)))
  const compact = series.length > 7
  return (
    <div className={`bars ${compact ? 'bars--compact' : ''}`} role="img" aria-label="Breaks per day">
      {series.map((d) => (
        <div key={d.date} className="bars__day" title={`${d.date}: ${d.done}${d.goal ? ` of ${d.goal}` : ''} breaks`}>
          <div className="bars__track">
            {d.goal > 0 && <div className="bars__goal" style={{ height: `${(d.goal / max) * 100}%` }} />}
            <div className={`bars__fill ${d.goal && d.done >= d.goal ? 'bars__fill--full' : ''}`} style={{ height: `${(d.done / max) * 100}%` }} />
          </div>
          {!compact && <span className="bars__label">{d.weekday}</span>}
        </div>
      ))}
    </div>
  )
}

// Daily, weekly and monthly reports that celebrate what the user did for body and mind.
export default function Reports({ companionName, onClose }) {
  const [period, setPeriod] = useState('week')
  const [report, setReport] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    setReport(null)
    setError(null)
    api
      .report(period)
      .then((r) => !cancelled && setReport(r))
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [period])

  return (
    <main className="reports" aria-label="Reports">
      <header className="topbar">
        <h2>📊 Your well-being report</h2>
        <button className="btn btn--ghost" onClick={onClose}>← Back</button>
      </header>

      <div className="row" role="tablist" aria-label="Report period">
        {PERIODS.map((p) => (
          <button key={p.value} role="tab" aria-selected={period === p.value} className={`chip ${period === p.value ? 'chip--on' : ''}`} onClick={() => setPeriod(p.value)}>
            {p.label}
          </button>
        ))}
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!report && !error && <p className="muted" role="status">{companionName} is adding things up…</p>}

      {report && (
        <>
          <section className="card highlights" aria-label="Highlights">
            <h3>🌟 {companionName} noticed</h3>
            <ul>
              {report.highlights.map((h) => <li key={h}>{h}</li>)}
            </ul>
          </section>

          <section className="card" aria-label="Summary">
            <div className="stats">
              <Stat icon="⏸️" value={report.totals.breaks} label="healthy breaks" />
              <Stat icon="⏱️" value={report.totals.minutes} label="minutes for you" />
              <Stat icon="🍏" value={report.totals.full_days} label="fully grown days" />
              <Stat icon="📅" value={`${report.consistency.percent}%`} label={`of workdays active (${report.consistency.active_days}/${report.consistency.workdays})`} />
            </div>
            {report.trend.change_percent > 0 && (
              <p className="success">📈 {report.trend.change_percent}% more breaks than the {report.period === 'day' ? 'day' : report.period} before.</p>
            )}
          </section>

          <section className="card" aria-label="Breaks per day">
            <h3>Breaks per day</h3>
            <Bars series={report.series} />
            <p className="muted">Green bars are your breaks; the light bars are the day's reminders.</p>
          </section>

          <section className="card" aria-label="Body and mind">
            <h3>Body &amp; mind</h3>
            <div className="stats">
              <Stat icon="🤸" value={report.wellbeing.physical.active_minutes} label="active minutes (stretch + walk)" />
              <Stat icon="🚶" value={report.wellbeing.physical.estimated_steps} label="estimated steps" />
              <Stat icon="💧" value={report.wellbeing.hydration.glasses} label="glasses of water" />
              <Stat icon="👀" value={report.wellbeing.eyes.eye_breaks} label="eye breaks" />
              <Stat icon="🧘" value={report.wellbeing.mind.mindful_pauses} label="mindful pauses" />
              <Stat icon="📝" value={report.wellbeing.mind.reflections} label="reflections" />
            </div>
          </section>

          {report.reflections.length > 0 && (
            <section className="card" aria-label="Your reflections">
              <h3>📝 Your reflections</h3>
              <ul className="reflections">
                {report.reflections.map((r) => (
                  <li key={`${r.date}-${r.note}`}>
                    <span className="muted">{r.date}</span> {r.note}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </main>
  )
}
