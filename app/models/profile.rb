class Profile < ApplicationRecord
  TIME_FORMAT = /\A([01]\d|2[0-3]):[0-5]\d\z/

  has_many :habits, dependent: :destroy
  has_many :check_ins, through: :habits

  has_secure_token :device_token

  validates :companion_name, presence: true, length: { maximum: 30 }
  validates :name, length: { maximum: 50 }
  validates :work_start, :work_end, :reminder_time, format: { with: TIME_FORMAT, message: "must look like 09:00" }
  validates :snooze_minutes, numericality: { only_integer: true, in: 1..240 }
  validate :work_end_after_start
  validate :workdays_are_valid
  validate :reminder_within_work_hours

  def active_habit
    habits.find_by(active: true)
  end

  def workday_numbers
    workdays.to_s.split(",").map(&:to_i)
  end

  def workday?(date)
    workday_numbers.include?(date.wday)
  end

  # One answer per day: "I did it" or "Not today" (counts across all habits).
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
      reminder_time: reminder_time,
      snooze_minutes: snooze_minutes,
      music_enabled: music_enabled
    }
  end

  private

  def reminder_within_work_hours
    return unless [ work_start, work_end, reminder_time ].all? { |t| t =~ TIME_FORMAT }
    return if reminder_time >= work_start && reminder_time < work_end

    errors.add(:reminder_time, "should be during your working hours")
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
