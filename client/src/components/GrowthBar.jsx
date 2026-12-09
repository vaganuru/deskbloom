export default function GrowthBar({ minion }) {
  return (
    <div className="growth">
      <div className="growth__labels">
        <strong>
          Level {minion.level}: {minion.stage_name}
        </strong>
        <span>
          {minion.max ? 'Fully grown!' : `${minion.points_to_next} more to grow into ${minion.next_stage_name}`}
        </span>
      </div>
      <div
        className="growth__track"
        role="progressbar"
        aria-label="Growth to next stage"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={minion.progress_percent}
      >
        <div className="growth__fill" style={{ width: `${minion.progress_percent}%` }} />
      </div>
      <p className="growth__message">{minion.message}</p>
    </div>
  )
}
