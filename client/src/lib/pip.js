import { t } from './i18n.js'

// What Pip says and does. Pip does each break with you, and says a little line when tapped.

// While the break timer runs, Pip acts out the same habit.
export const ACTIVITY_TEXT = {
  water: '{name} is sipping water with you 💧',
  stretch: '{name} is stretching with you. Reach up high! 🤸',
  walk: '{name} is marching along with you 🚶',
  rest_eyes: '{name} is resting too. Look far away and blink slowly 👀',
  seated_stretch: '{name} is stretching in their seat with you 🪑',
  breathe: '{name} is breathing with you 🌬️',
}

export const activityText = (kind, name = 'Pip') => (ACTIVITY_TEXT[kind] ? t(ACTIVITY_TEXT[kind], { name }) : null)

// Deep breathing: in for 4, hold for 4, out for 6 (the same as the habit's steps).
export const BREATH_PHASES = [
  { text: 'Breathe in…', seconds: 4 },
  { text: 'Hold…', seconds: 4 },
  { text: 'Breathe out slowly…', seconds: 6 },
]
const BREATH_CYCLE = BREATH_PHASES.reduce((sum, p) => sum + p.seconds, 0)

export function breathPhase(elapsedSeconds) {
  let t = ((elapsedSeconds % BREATH_CYCLE) + BREATH_CYCLE) % BREATH_CYCLE
  for (const phase of BREATH_PHASES) {
    if (t < phase.seconds) return phase.text
    t -= phase.seconds
  }
  /* c8 ignore next */
  return BREATH_PHASES[0].text
}

const ALWAYS = ['Hehe, that tickles! 🍏', 'Boop! Hi there! 👋', "I'm so happy we're doing this together.", 'You and me, one small break at a time. 🌱']

const BY_STAGE = {
  seed: "I'm just a tiny seed. One break and I'll sprout!",
  sprout: 'Look, my first leaves! 🌿',
  sapling: "I'm getting rounder every break!",
  blossom: 'I have a flower now. Do you like it? 🌸',
  baby_apple: 'Arms! I have arms! Want a high five? ✋',
  minion: "Fully grown, thanks to you! 👑",
}

const BY_HABIT = {
  water: 'Have you had a sip of water lately? 💧',
  stretch: 'My stem gets stiff too. Stretch with me later? 🤸',
  walk: 'I love it when we go for a little walk. 🚶',
  rest_eyes: 'Your eyes work hard. Give them a rest soon. 👀',
  seated_stretch: 'A little stretch in your chair? I can do it too! 🪑',
  breathe: 'Slow breath in… and out. Ahh, better. 🌬️',
}

function byTime(hour) {
  if (hour < 12) return "Good morning! Let's start the day gently. ☀️"
  if (hour < 17) return 'Afternoon slump? A little break helps us both. ☕'
  return "We're nearly done for today. I'm proud of us! 🌙"
}

// Every line Pip could say right now, so a tap always fits the moment.
export function pipLines({ stage, kind, hour }) {
  return [...ALWAYS, BY_STAGE[stage], BY_HABIT[kind], byTime(hour)].filter(Boolean)
}

// Picks a line, never the same one twice in a row.
export function pickLine(lines, previous, random = Math.random) {
  const choices = lines.length > 1 ? lines.filter((l) => l !== previous) : lines
  return choices[Math.floor(random() * choices.length)]
}
