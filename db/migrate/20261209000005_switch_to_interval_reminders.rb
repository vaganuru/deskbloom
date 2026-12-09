# Reminders now come every 45, 60 or 90 minutes during working hours, and the minion
# grows through one full cycle per day. Fixed-time reminders and the harvest are gone.
class SwitchToIntervalReminders < ActiveRecord::Migration[8.1]
  def change
    remove_column :profiles, :reminder_mode, :string, null: false, default: "daily"
    remove_column :profiles, :reminder_times, :string, null: false, default: "10:00,13:00,16:00"
    remove_column :profiles, :reminder_time, :string, null: false, default: "10:00"
    change_column_default :profiles, :reminder_interval_minutes, from: 90, to: 60
    add_column :profiles, :remind_after_meetings, :boolean, null: false, default: false
    add_column :profiles, :sounds_enabled, :boolean, null: false, default: true
    remove_column :habits, :growth_points, :integer, null: false, default: 0
    remove_column :habits, :generation, :integer, null: false, default: 1
  end
end
