import { t, plural } from '../lib/i18n.js'

export default function GrowthBar({ minion }) {
  return (
    <div className="growth">
      <div className="growth__labels">
        <strong>
          {t('Level {n}: {stage}', { n: minion.level, stage: minion.stage_name })}
        </strong>
        <span>
          {minion.max
            ? t('Fully grown today!')
            : plural(minion.points_to_next, '{n} more break to {stage}', '{n} more breaks to {stage}', { stage: minion.next_stage_name })}
        </span>
      </div>
      <div
        className="growth__track"
        role="progressbar"
        aria-label={t("Today's growth")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={minion.progress_percent}
      >
        <div className="growth__fill" style={{ width: `${minion.progress_percent}%` }} />
      </div>
      <p className="muted">{t('{done} of {goal} breaks today', { done: minion.done, goal: minion.goal })}</p>
      <p className="growth__message">{minion.message}</p>
    </div>
  )
}
