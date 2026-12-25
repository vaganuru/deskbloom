import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { mark, t } from '../lib/i18n.js'
import { AppleIcon, BackIcon, CalendarIcon, ClockIcon, HabitIcon, NoteIcon, PauseIcon, TrendIcon } from './Icons.jsx'

const TREND = {
  day: mark('{n}% more breaks than the day before.'),
  week: mark('{n}% more breaks than the week before.'),
  month: mark('{n}% more breaks than the month before.'),
}

const PERIODS = [
  { value: 'day', label: mark('Today') },
  { value: 'week', label: mark('This week') },
  { value: 'month', label: mark('This month') },
]

function Stat({ icon, value, label }) {
  return (
    <div className="stat">
      <span className="stat__icon">{icon}</span>
      <strong className="stat__value">{value}</strong>
      <span className="stat__label">{t(label)}</span>
    </div>
  )
}

function Bars({ series }) {
  const max = Math.max(1, ...series.map((d) => Math.max(d.done, d.goal)))
  const compact = series.length > 7
  return (
    <div className={`bars ${compact ? 'bars--compact' : ''}`} role="img" aria-label={t('Breaks per day')}>
      {series.map((d) => (
        <div key={d.date} className="bars__day" title={d.goal ? t('{date}: {done} of {goal} breaks', { date: d.date, done: d.done, goal: d.goal }) : t('{date}: {n} breaks', { date: d.date, n: d.done })}>
          <div className="bars__track">
            {d.goal > 0 && <div className="bars__goal" style={{ height: `${(d.goal / max) * 100}%` }} />}
            <div className={`bars__fill ${d.goal && d.done >= d.goal ? 'bars__fill--full' : ''}`} style={{ height: `${(d.done / max) * 100}%` }} />
          </div>
          {!compact && <span className="bars__label">{t(d.weekday)}</span>}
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
    <main className="reports" aria-label={t('Reports')}>
      <header className="topbar">
        <h2>{t('Your well-being report')}</h2>
        <button className="btn btn--ghost" onClick={onClose}><BackIcon />{t('Back')}</button>
      </header>

      <div className="row" role="tablist" aria-label={t('Report period')}>
        {PERIODS.map((p) => (
          <button key={p.value} role="tab" aria-selected={period === p.value} className={`chip ${period === p.value ? 'chip--on' : ''}`} onClick={() => setPeriod(p.value)}>
            {t(p.label)}
          </button>
        ))}
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {!report && !error && <p className="muted" role="status">{t('{name} is adding things up…', { name: companionName })}</p>}

      {report && (
        <>
          <section className="card highlights" aria-label={t('Highlights')}>
            <h3>{t('{name} noticed', { name: companionName })}</h3>
            <ul>
              {report.highlights.map((h) => <li key={h}>{h}</li>)}
            </ul>
          </section>

          <section className="card" aria-label={t('Summary')}>
            <div className="stats">
              <Stat icon={<PauseIcon />} value={report.totals.breaks} label={mark('healthy breaks')} />
              <Stat icon={<ClockIcon />} value={report.totals.minutes} label={mark('minutes for you')} />
              <Stat icon={<AppleIcon />} value={report.totals.full_days} label={mark('fully grown days')} />
              <Stat icon={<CalendarIcon />} value={`${report.consistency.percent}%`} label={t('of workdays active ({active}/{total})', { active: report.consistency.active_days, total: report.consistency.workdays })} />
            </div>
            {report.trend.change_percent > 0 && (
              <p className="success with-icon"><TrendIcon />{t(TREND[report.period] || TREND.week, { n: report.trend.change_percent })}</p>
            )}
          </section>

          <section className="card" aria-label={t('Breaks per day')}>
            <h3>{t('Breaks per day')}</h3>
            <Bars series={report.series} />
            <p className="muted">{t("Green bars are your breaks; the light bars are the day's reminders.")}</p>
          </section>

          <section className="card" aria-label={t('Body & mind')}>
            <h3>{t('Body & mind')}</h3>
            <div className="stats">
              <Stat icon={<HabitIcon kind="stretch" />} value={report.wellbeing.physical.active_minutes} label={mark('active minutes (stretch + walk)')} />
              <Stat icon={<HabitIcon kind="walk" />} value={report.wellbeing.physical.estimated_steps} label={mark('estimated steps')} />
              <Stat icon={<HabitIcon kind="water" />} value={report.wellbeing.hydration.glasses} label={mark('glasses of water')} />
              <Stat icon={<HabitIcon kind="rest_eyes" />} value={report.wellbeing.eyes.eye_breaks} label={mark('eye breaks')} />
              <Stat icon={<HabitIcon kind="breathe" />} value={report.wellbeing.mind.mindful_pauses} label={mark('mindful pauses')} />
              <Stat icon={<NoteIcon />} value={report.wellbeing.mind.reflections} label={mark('reflections')} />
            </div>
          </section>

          {report.reflections.length > 0 && (
            <section className="card" aria-label={t('Your reflections')}>
              <h3>{t('Your reflections')}</h3>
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
