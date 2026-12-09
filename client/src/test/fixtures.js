export const catalog = {
  habits: [
    { kind: 'water', title: 'Drink water', emoji: '💧', description: 'Stay hydrated.', instruction: 'Drink a glass of water.', durations: [1, 2, 3], default_duration: 1 },
    { kind: 'walk', title: 'Short walk', emoji: '🚶', description: 'Move.', instruction: 'Walk around.', durations: [5, 10, 15], default_duration: 5 },
  ],
  stages: [],
}

export const minion = (over = {}) => ({
  points: 0, max_points: 10, level: 1, stage: 'seed', stage_name: 'Apple Seed', message: 'A tiny seed.',
  next_stage_name: 'Sprout', points_to_next: 1, progress_percent: 0, max: false, ...over,
})

export const days = Array.from({ length: 7 }, (_, i) => ({
  date: `2026-12-0${i + 3}`, weekday: ['Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'][i],
  status: ['done', 'skipped', 'rest', 'rest', 'not_today', 'done', 'today'][i], done_count: i === 0 ? 1 : 0,
}))

export const dashboard = (over = {}) => ({
  profile: { name: 'Tester 1', companion_name: 'Pip', work_start: '09:00', work_end: '17:00', workdays: [1, 2, 3, 4, 5], reminder_time: '10:00', snooze_minutes: 15, music_enabled: true,
    reminder_mode: 'daily', reminder_times: ['10:00', '13:00', '16:00'], reminder_interval_minutes: 90, meeting_buffer_minutes: 5 },
  habit: { id: 1, kind: 'water', title: 'Drink water', emoji: '💧', instruction: 'Drink a glass of water.', steps: [], tip: null, duration_minutes: 1, generation: 1, minions_grown: 0, remind_at: null },
  minion: minion(),
  today: { date: '2026-12-09', workday: true, done_count: 0, skipped: false, checked_in: false },
  history: { days_done: 2, total_done: 5, days },
  ...over,
})
