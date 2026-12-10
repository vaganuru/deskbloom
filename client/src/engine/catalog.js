// The habits a user can pick from. A habit has simple `instruction` text, or numbered
// `steps` plus a safety `tip`. Texts are in English and translated where they are shown.
import { mark, t } from '../lib/i18n.js'

export const HABITS = {
  water: {
    title: mark('Drink water'),
    emoji: '💧',
    description: mark('A gentle pause for a refreshing sip.'),
    instruction: mark('Fill a glass of water and drink it slowly, sip by sip.'),
    steps: [],
    tip: null,
    durations: [1, 2, 3],
    default_duration: 1,
  },
  stretch: {
    title: mark('Stretch'),
    emoji: '🤸',
    description: mark('Loosen your shoulders and back for a moment.'),
    instruction: mark('Stretch slowly, one step at a time.'),
    steps: [
      mark('Roll your shoulders backwards 10 times'),
      mark('Bend forward slowly and let your arms hang for a few breaths'),
      mark('Rise up on your tiptoes 10 times'),
    ],
    tip: mark('Move gently, never into pain.'),
    durations: [2, 3, 5],
    default_duration: 3,
  },
  walk: {
    title: mark('Short walk'),
    emoji: '🚶',
    description: mark('Step away from the desk and move your legs.'),
    instruction: mark('Step away from your desk and walk around, inside or outside.'),
    steps: [],
    tip: null,
    durations: [5, 10, 15],
    default_duration: 5,
  },
  rest_eyes: {
    title: mark('Rest your eyes'),
    emoji: '👀',
    description: mark('Look into the distance and let your eyes soften.'),
    instruction: mark('Look at something about 6 metres away, blink slowly, and relax your eyes.'),
    steps: [],
    tip: null,
    durations: [1, 2, 3],
    default_duration: 1,
  },
  // For everyone who'd rather stay seated, including wheelchair users or anyone with limited mobility.
  seated_stretch: {
    title: mark('Seated stretch'),
    emoji: '🪑',
    description: mark('Gentle stretches you can do without leaving your chair.'),
    instruction: mark('Stay seated and stretch gently.'),
    steps: [
      mark('Sit tall with your feet flat on the floor'),
      mark('Slowly turn your head left, then right, 5 times'),
      mark('Reach both arms up and hold for 3 slow breaths'),
      mark('Hold the chair and gently twist to each side'),
    ],
    tip: mark('Stay seated and move gently, never into pain.'),
    durations: [1, 2, 3],
    default_duration: 2,
  },
  // For long screen days: a short breathing break calms the mind and eases stress.
  breathe: {
    title: mark('Deep breathing'),
    emoji: '🌬️',
    description: mark('Calm your mind with a few slow, deep breaths.'),
    instruction: mark('Breathe slowly and let your shoulders drop.'),
    steps: [
      mark('Sit back and let your shoulders drop'),
      mark('Breathe in through your nose for 4 counts'),
      mark('Hold for 4 counts, then breathe out slowly for 6 counts'),
      mark('Repeat 5 times'),
    ],
    tip: mark('If you feel dizzy, go back to breathing normally.'),
    durations: [1, 2, 3],
    default_duration: 1,
  },
}

export const KINDS = Object.keys(HABITS)
export const isKind = (kind) => Object.hasOwn(HABITS, kind)

// A habit's details in the current language.
export function habitDetails(kind) {
  const data = HABITS[kind]
  return {
    ...data,
    title: t(data.title),
    description: t(data.description),
    instruction: t(data.instruction),
    tip: data.tip && t(data.tip),
    steps: data.steps.map((step) => t(step)),
  }
}

export const catalogHabits = () => KINDS.map((kind) => ({ ...habitDetails(kind), kind }))
