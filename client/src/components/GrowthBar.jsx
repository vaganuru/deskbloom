export default function GrowthBar({ minion }) {
  return (
    <div className="growth">
      <div className="growth__labels">
        <strong>
          Level {minion.level}: {minion.stage_name}
        </strong>
        <span>
          {minion.max ? 'Fully grown today!' : `${minion.points_to_next} more ${minion.points_to_next === 1 ? 'break' : 'breaks'} to ${minion.next_stage_name}`}
        </span>
      </div>
      <div
        className="growth__track"
        role="progressbar"
        aria-label="Today's growth"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={minion.progress_percent}
      >
        <div className="growth__fill" style={{ width: `${minion.progress_percent}%` }} />
      </div>
      <p className="muted">{minion.done} of {minion.goal} breaks today</p>
      <p className="growth__message">{minion.message}</p>
    </div>
  )
}
