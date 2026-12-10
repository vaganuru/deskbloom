import Minion from './Minion.jsx'

const SHOWN = 30
const dateLabel = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })

// Pip's orchard: every day Pip grows fully, a little Pip is planted here. No streaks, no gaps shown.
export default function Orchard({ orchard, companionName = 'Pip' }) {
  if (!orchard) return null
  const { total, trees } = orchard
  return (
    <section className="card orchard" aria-label={`${companionName}'s orchard`}>
      <h3>🌳 {companionName}'s orchard</h3>
      {total === 0 ? (
        <p className="muted">
          Every day {companionName} grows fully, a little tree is planted here. Your first one is waiting! 🌱
        </p>
      ) : (
        <>
          <ul className="orchard__trees">
            {trees.slice(0, SHOWN).map((tree) => (
              <li key={tree.date} className="orchard__tree" title={`${dateLabel(tree.date)}: ${tree.breaks} breaks`}>
                <Minion stage="minion" animation="still" size={56} label={`Fully grown on ${dateLabel(tree.date)}`} />
                <span className="orchard__emoji" aria-hidden="true">{tree.emoji}</span>
              </li>
            ))}
          </ul>
          <p className="muted">
            {total} fully grown {total === 1 ? 'day' : 'days'} so far
            {total > SHOWN ? ` · showing the latest ${SHOWN}` : ''}. Every one of them was you. 🍏
          </p>
        </>
      )}
    </section>
  )
}
