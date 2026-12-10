class Profile < ApplicationRecord
  TIME_FORMAT = /\A([01]\d|2[0-3]):[0-5]\d\z/
  # Remote workers get a nudge every 45, 60 or 90 minutes during working hours.
  REMINDER_INTERVALS = [ 45, 60, 90 ].freeze
  # Test mode only: shorter waits between breaks for quick testing.
  TEST_WAITS = [ 1, 2, 5 ].freeze

  has_many :habits, dependent: :destroy
  has_many :check_ins, through: :habits

  has_secure_token :device_token

  validates :companion_name, presence: true, length: { maximum: 30 }
  validates :name, length: { maximum: 50 }
  validates :work_start, :work_end, format: { with: TIME_FORMAT, message: "must look like 09:00" }
  validates :snooze_minutes, numericality: { only_integer: true, in: 1..240 }
  validates :reminder_interval_minutes, inclusion: { in: REMINDER_INTERVALS, message: "must be 45, 60 or 90 minutes" }
  validates :test_wait_minutes, inclusion: { in: TEST_WAITS, message: "must be 1, 2 or 5 minutes" }, allow_nil: true
  validates :meeting_buffer_minutes, numericality: { only_integer: true, in: 0..60 }
  validate :work_end_after_start
  validate :workdays_are_valid
  validate :day_has_a_reminder
  validate :mix_is_valid
  validate :quiet_hours_are_valid

  # Up to this many extra habits can take turns with the main habit.
  MAX_MIX = 4

  # The main habit, picked in onboarding or settings.
  def active_habit
    habits.find_by(active: true)
  end

  # The extra habits in the daily mix, without the main one.
  def mix_list
    main = active_habit&.kind
    mix_kinds.to_s.split(",").map(&:strip).reject { |k| k.blank? || k == main }.uniq
  end

  # The habits of the day, in the order they take turns: main first, then the mix.
  def rotation
    main = active_habit
    return [] unless main

    [ main ] + mix_list.map { |kind| mix_habit(kind) }
  end

  # The habit for the next break today: each "I did it" moves on to the next one in the mix.
  def current_habit(date)
    list = rotation
    return if list.empty?

    list[check_ins.done.where(on_date: date).count % list.size]
  end

  # Quiet hours: no reminders, and no breaks counted, between quiet_start and quiet_end.
  def quiet?(hhmm)
    quiet_start.present? && quiet_end.present? && hhmm >= quiet_start && hhmm < quiet_end
  end

  def workday_numbers
    workdays.to_s.split(",").map(&:to_i)
  end

  def workday?(date)
    workday_numbers.include?(date.wday)
  end

  # Reminder times in one working day, e.g. 09:00-17:00 every 60 min -> 10:00, 11:00 ... 16:00.
  def reminder_slots
    return [] unless work_start =~ TIME_FORMAT && work_end =~ TIME_FORMAT && reminder_interval_minutes.to_i.positive?

    start = minutes(work_start)
    finish = minutes(work_end)
    (start + reminder_interval_minutes...finish).step(reminder_interval_minutes)
                                                .map { |m| format("%02d:%02d", m / 60, m % 60) }
                                                .reject { |slot| quiet?(slot) }
  end

  # How many "I did it" make a full day: one per reminder.
  def daily_goal
    reminder_slots.size
  end

  # Minutes between two breaks: the reminder interval, or the tester's short wait in test mode.
  def break_wait_minutes
    TestMode.enabled? && test_wait_minutes ? test_wait_minutes : reminder_interval_minutes
  end

  # One break per reminder interval: after an "I did it", the next one opens
  # break_wait_minutes later. Returns nil when a break is open now.
  def next_break_at(date, now)
    last = check_ins.done.where(on_date: date).maximum(:created_at)
    return unless last

    opens = last + break_wait_minutes.minutes
    opens if opens > now
  end

  def checked_in_on?(date)
    check_ins.exists?(on_date: date)
  end

  def as_json(*)
    {
      name: name,
      companion_name: companion_name,
      work_start: work_start,
      work_end: work_end,
      workdays: workday_numbers,
      reminder_interval_minutes: reminder_interval_minutes,
      break_wait_minutes: break_wait_minutes,
      test_wait_minutes: TestMode.enabled? ? test_wait_minutes : nil,
      reminder_slots: reminder_slots,
      daily_goal: daily_goal,
      remind_after_meetings: remind_after_meetings,
      meeting_buffer_minutes: meeting_buffer_minutes,
      snooze_minutes: snooze_minutes,
      music_enabled: music_enabled,
      sounds_enabled: sounds_enabled,
      mix_kinds: mix_list,
      quiet_start: quiet_start,
      quiet_end: quiet_end
    }
  end

  private

  # A habit of the mix keeps its own row for its check-ins; an old one is reused.
  def mix_habit(kind)
    habits.where(kind: kind, active: false).order(:id).last ||
      habits.create!(kind: kind, active: false, duration_minutes: HabitCatalog.fetch(kind)[:default_duration])
  end

  def mix_is_valid
    kinds = mix_kinds.to_s.split(",").map(&:strip).reject(&:blank?)
    errors.add(:mix_kinds, "can only use the habits on the list") if (kinds - HabitCatalog.kinds).any?
    errors.add(:mix_kinds, "can have at most #{MAX_MIX} extra habits") if kinds.uniq.size > MAX_MIX
  end

  def quiet_hours_are_valid
    return if quiet_start.blank? && quiet_end.blank?

    if quiet_start.blank? || quiet_end.blank?
      errors.add(:base, "Quiet hours need a start and an end")
    elsif quiet_start !~ TIME_FORMAT || quiet_end !~ TIME_FORMAT
      errors.add(:base, "Quiet hours must look like 12:30")
    elsif quiet_end <= quiet_start
      errors.add(:quiet_end, "should be after the quiet start")
    end
  end

  def minutes(hhmm)
    h, m = hhmm.split(":").map(&:to_i)
    (h * 60) + m
  end

  def day_has_a_reminder
    return if errors.any? || reminder_slots.any?

    errors.add(:base, "Your working hours need to be longer than the reminder interval")
  end

  def work_end_after_start
    return unless work_start =~ TIME_FORMAT && work_end =~ TIME_FORMAT
    errors.add(:work_end, "should be after your start time") if work_end <= work_start
  end

  def workdays_are_valid
    days = workdays.to_s.split(",")
    if days.empty?
      errors.add(:workdays, "pick at least one day")
    elsif days.any? { |d| d !~ /\A[0-6]\z/ }
      errors.add(:workdays, "must be day numbers from 0 (Sunday) to 6 (Saturday)")
    end
  end
end
