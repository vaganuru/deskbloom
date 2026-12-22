import Minion from './Minion.jsx'
import { HabitIcon } from './Icons.jsx'
import { getLanguage, plural, t } from '../lib/i18n.js'

const SHOWN = 30
const dateLabel = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString(getLanguage(), { weekday: 'short', day: 'numeric', month: 'short' })

// Pip's orchard: every day Pip grows fully, a little Pip is planted here. No streaks, no gaps shown.
export default function Orchard({ orchard, companionName = 'Pip' }) {
  if (!orchard) return null
  const { total, trees } = orchard
  return (
    <section className="card orchard" aria-label={t("{name}'s orchard", { name: companionName })}>
      <h3>{t("{name}'s orchard", { name: companionName })}</h3>
      {total === 0 ? (
        <p className="muted">
          {t('Every day {name} grows fully, a little tree is planted here. Your first one is waiting!', { name: companionName })}
        </p>
      ) : (
        <>
          <ul className="orchard__trees">
            {trees.slice(0, SHOWN).map((tree) => (
              <li key={tree.date} className="orchard__tree" title={t('{date}: {n} breaks', { date: dateLabel(tree.date), n: tree.breaks })}>
                <Minion stage="minion" animation="still" size={56} label={t('Fully grown on {date}', { date: dateLabel(tree.date) })} />
                <span className="orchard__habit"><HabitIcon kind={tree.kind} /></span>
              </li>
            ))}
          </ul>
          <p className="muted">
            {plural(total, '{n} fully grown day so far', '{n} fully grown days so far')}
            {total > SHOWN ? t(' · showing the latest {n}', { n: SHOWN }) : ''}. {t('Every one of them was you.')}
          </p>
        </>
      )}
    </section>
  )
}
