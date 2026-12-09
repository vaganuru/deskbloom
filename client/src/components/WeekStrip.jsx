const LABEL = { done: 'Fully grown', partial: 'Some breaks', skipped: 'Rested', not_today: 'Not today', rest: 'Day off', today: 'Today' }
const ICON = { done: '🍏', partial: '🌱', skipped: '🤗', not_today: '·', rest: '–', today: '⭐' }

export default function WeekStrip({ history }) {
  return (
    <section className="card week" aria-label="Your week">
      <h3>Your week</h3>
      <ol className="week__days">
        {history.days.map((day) => (
          <li key={day.date} className={`week__day week__day--${day.status}`} title={`${day.date}: ${LABEL[day.status]}`}>
            <span className="week__icon" aria-hidden="true">
              {ICON[day.status]}
            </span>
            <span className="week__name">{day.weekday}</span>
            <span className="sr-only">{LABEL[day.status]}</span>
          </li>
        ))}
      </ol>
      <p className="muted">
        Pip fully grew on {history.days_done} of the last 7 days · {history.total_done} breaks in total
      </p>
    </section>
  )
}
