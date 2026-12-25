// All sounds are generated with the Web Audio API, so there are no music files
// and no licensing questions. Browsers only allow sound after a user click,
// and every sound here starts from a click (DISCO-41).
let ctx = null

function context() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext
  if (!AudioCtx) return null
  if (!ctx) ctx = new AudioCtx()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

const NOTE = { C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, E6: 1318.5, G6: 1568, A4: 440, G4: 392, E4: 329.63, C4: 261.63, D4: 293.66 }

function play(notes, { type = 'triangle', volume = 0.15, beat = 0.18, started = [] } = {}) {
  const ac = context()
  if (!ac) return 0
  let t = ac.currentTime + 0.02
  for (const [name, beats = 1] of notes) {
    const length = beats * beat
    if (name) {
      const osc = ac.createOscillator()
      const gain = ac.createGain()
      osc.type = type
      osc.frequency.value = NOTE[name]
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(volume, t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, t + length * 0.95)
      osc.connect(gain).connect(ac.destination)
      osc.start(t)
      osc.stop(t + length)
      started.push(osc)
    }
    t += length
  }
  return t - ac.currentTime
}

// A tiny "ting" each time Pip grows a step.
export const playGrow = () => play([['E6', 0.6], ['G6', 1.4]], { type: 'sine', volume: 0.12, beat: 0.12 })

// A tiny "boop" when you tap Pip.
export const playBoop = () => play([['G5', 0.5], ['C6', 1]], { type: 'sine', volume: 0.1, beat: 0.1 })

// A soft two-note "ding" when the next break opens.
export const playChime = () => play([['C6', 1], ['G5', 2]], { type: 'sine', volume: 0.14, beat: 0.2 })

// Level-up track (DISCO-45).
export const playLevelUp = () => play([['G5'], ['C6'], ['E6'], [null], ['C6'], ['E6'], ['G6', 3]], { type: 'square', volume: 0.08 })

// The big celebration ringtone when the minion is fully grown.
export const playCelebration = () =>
  play(
    [
      ['C5'], ['E5'], ['G5'], ['C6'], ['G5'], ['C6'], ['E6', 2],
      ['D5'], ['F5'], ['A5'], ['D5'], ['A5'], ['C6'], ['B5', 2],
      ['C6'], ['G5'], ['E5'], ['G5'], ['C6'], ['E6'], ['G6', 4],
    ],
    { type: 'square', volume: 0.07, beat: 0.15 },
  )

// Calm looping music while doing the task (DISCO-43). Returns a stop function.
export function startTaskMusic() {
  const phrase = [['C4', 2], ['E4', 2], ['G4', 2], ['A4', 2], ['G4', 2], ['E4', 2], ['D4', 2], ['E4', 2]]
  let stopped = false
  let timer = null
  let notes = []
  const loop = () => {
    if (stopped) return
    notes = []
    const seconds = play(phrase, { type: 'sine', volume: 0.06, beat: 0.35, started: notes })
    timer = setTimeout(loop, Math.max(seconds, 1) * 1000)
  }
  loop()
  return () => {
    stopped = true
    clearTimeout(timer)
    // The phrase is planned ahead; cut it off, so the music ends right away.
    notes.forEach((osc) => osc.stop())
  }
}
