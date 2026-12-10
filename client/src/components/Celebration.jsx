import { useMemo } from 'react'
import Minion from './Minion.jsx'

const COLORS = ['#7ccf4c', '#ffd54a', '#ff9aa2', '#6ec6ff', '#b388ff']

export default function Celebration({ companionName, minionsGrown, onClose }) {
  const confetti = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => ({
        left: `${(i * 37) % 100}%`,
        delay: `${(i % 10) * 0.15}s`,
        color: COLORS[i % COLORS.length],
      })),
    [],
  )

  return (
    <div className="celebration" role="dialog" aria-modal="true" aria-label="Your buddy is fully grown">
      {confetti.map((c, i) => (
        <span key={i} className="confetti" style={{ left: c.left, animationDelay: c.delay, background: c.color }} />
      ))}
      <div className="celebration__card card">
        <Minion stage="minion" animation="dance" mood="proud" size={220} />
        <h2>🎉 {companionName} is fully grown! 🎉</h2>
        <p>You took every break today. Your body and mind thank you!</p>
        <p className="muted">Tomorrow I start again as a little seed. 🌱</p>
        {minionsGrown > 0 && <p className="muted">Fully grown days so far: {minionsGrown}</p>}
        <button className="btn btn--primary" onClick={onClose}>Yay! 🎉</button>
      </div>
    </div>
  )
}
