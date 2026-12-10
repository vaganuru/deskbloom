import { mark, t } from '../lib/i18n.js'

const LABEL = { done: mark('Fully grown'), partial: mark('Some breaks'), skipped: mark('Rested'), not_today: mark('Not today'), rest: mark('Day off'), today: mark('Today') }
const ICON = { done: '🍏', partial: '🌱', skipped: '🤗', not_today: '·', rest: '–', today: '⭐' }

export default function WeekStrip({ history }) {
  return (
    <section className="card week" aria-label={t('Your week')}>
      <h3>{t('Your week')}</h3>
      <ol className="week__days">
        {history.days.map((day) => (
          <li key={day.date} className={`week__day week__day--${day.status}`} title={`${day.date}: ${t(LABEL[day.status])}`}>
            <span className="week__icon" aria-hidden="true">
              {ICON[day.status]}
            </span>
            <span className="week__name">{t(day.weekday)}</span>
            <span className="sr-only">{t(LABEL[day.status])}</span>
          </li>
        ))}
      </ol>
      <p className="muted">
        {t('Pip fully grew on {done} of the last 7 days · {total} breaks in total', { done: history.days_done, total: history.total_done })}
      </p>
    </section>
  )
}
