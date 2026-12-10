// Every workday Pip starts as a seed. Each "I did it" grows Pip a little; completing
// every reminder of the day grows Pip into a fully grown, crowned green apple.
import { mark, t } from '../lib/i18n.js'

export const STAGES = [
  { level: 1, key: 'seed', name: mark('Apple Seed'), message: mark("A new day, a new seed. Let's grow!") },
  { level: 2, key: 'sprout', name: mark('Sprout'), message: mark('Look, a little sprout!') },
  { level: 3, key: 'sapling', name: mark('Sapling'), message: mark('Growing taller with every break.') },
  { level: 4, key: 'blossom', name: mark('Blossom'), message: mark('Blooming beautifully!') },
  { level: 5, key: 'baby_apple', name: mark('Baby Green Apple'), message: mark('A little green apple appears.') },
  { level: 6, key: 'minion', name: mark('Crowned Apple'), message: mark('Fully grown! What a day!') },
]

const LAST = STAGES.length - 1

// 0 -> seed, all done -> crowned apple, the steps in between spread over stages 2-5.
export function stageIndex(done, goal) {
  if (done <= 0) return 0
  if (done >= goal) return LAST
  return 1 + Math.floor(((done - 1) * (LAST - 1)) / (goal - 1))
}

export function growth(doneCount, goalCount) {
  const goal = Math.max(Math.trunc(goalCount) || 0, 1)
  const done = Math.min(Math.max(Math.trunc(doneCount) || 0, 0), goal)
  const index = stageIndex(done, goal)
  const max = done >= goal
  return { done, goal, index, stage: STAGES[index], max }
}

// Breaks still needed to reach the next stage.
function pointsToNext({ done, goal, index, max }) {
  if (max) return 0
  for (let d = done + 1; d <= goal; d++) if (stageIndex(d, goal) > index) return d - done
  return 0
}

export function growthJson(doneCount, goalCount) {
  const g = growth(doneCount, goalCount)
  const next = g.max ? null : STAGES[g.index + 1]
  return {
    done: g.done,
    goal: g.goal,
    level: g.stage.level,
    stage: g.stage.key,
    stage_name: t(g.stage.name),
    message: t(g.stage.message),
    next_stage_name: next ? t(next.name) : null,
    points_to_next: pointsToNext(g),
    progress_percent: Math.round((g.done / g.goal) * 100),
    max: g.max,
  }
}

export const stagesJson = () => STAGES.map((s) => ({ level: s.level, key: s.key, name: t(s.name) }))
