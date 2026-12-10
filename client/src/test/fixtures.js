export const catalog = {
  habits: [
    { kind: 'water', title: 'Drink water', emoji: '💧', description: 'Stay hydrated.', instruction: 'Drink a glass of water.', steps: [], tip: null, durations: [1, 2, 3], default_duration: 1 },
    { kind: 'walk', title: 'Short walk', emoji: '🚶', description: 'Move.', instruction: 'Walk around.', steps: [], tip: null, durations: [5, 10, 15], default_duration: 5 },
  ],
  stages: [],
}

export const minion = (over = {}) => ({
  done: 0, goal: 7, level: 1, stage: 'seed', stage_name: 'Apple Seed', message: 'A new day, a new seed.',
  next_stage_name: 'Sprout', points_to_next: 1, progress_percent: 0, max: false, ...over,
})

export const days = Array.from({ length: 7 }, (_, i) => ({
  date: `2026-12-0${i + 3}`, weekday: ['Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'][i],
  status: ['done', 'skipped', 'rest', 'rest', 'not_today', 'partial', 'today'][i], done_count: i === 0 ? 7 : 0, goal: 7,
}))

export const SLOTS_60 = ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00']

export const dashboard = (over = {}) => ({
  profile: {
    name: 'Tester 1', companion_name: 'Pip', work_start: '09:00', work_end: '17:00', workdays: [1, 2, 3, 4, 5],
    reminder_interval_minutes: 60, break_wait_minutes: 60, test_wait_minutes: null, reminder_slots: SLOTS_60, daily_goal: 7, remind_after_meetings: false,
    meeting_buffer_minutes: 5, snooze_minutes: 15, music_enabled: true, sounds_enabled: true, mix_kinds: [], quiet_start: null, quiet_end: null,
  },
  habit: { id: 1, kind: 'water', title: 'Drink water', emoji: '💧', instruction: 'Drink a glass of water.', steps: [], tip: null, duration_minutes: 1, minions_grown: 0, remind_at: null },
  minion: minion(),
  today: { date: '2026-12-09', workday: true, done_count: 0, goal: 7, complete: false, skipped: false, checked_in: false, habit_locked: false, next_break_at: null },
  history: { days_done: 1, total_done: 12, days },
  orchard: { total: 0, trees: [] },
  rotation: [{ kind: 'water', title: 'Drink water', emoji: '💧' }],
  ...over,
})

export const report = (over = {}) => ({
  period: 'week', from: '2026-12-03', to: '2026-12-09',
  totals: { breaks: 12, minutes: 30, full_days: 1 },
  wellbeing: {
    physical: { active_minutes: 20, stretches: 4, walks: 1, estimated_steps: 500 },
    hydration: { glasses: 5 },
    eyes: { eye_breaks: 2, minutes: 2 },
    mind: { mindful_pauses: 12, screen_free_minutes: 30, reflections: 1 },
  },
  consistency: { active_days: 4, workdays: 5, percent: 80 },
  trend: { previous_breaks: 6, change_percent: 100 },
  series: days.map((d) => ({ date: d.date, weekday: d.weekday, done: d.done_count, goal: d.goal })),
  reflections: [{ date: '2026-12-04', note: 'Back-to-back calls' }],
  highlights: ['You took 12 healthy breaks away from your screen.', 'You moved your body for 20 minutes.'],
  ...over,
})
