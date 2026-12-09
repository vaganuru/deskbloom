class AddReminderModesToProfiles < ActiveRecord::Migration[8.1]
  def change
    add_column :profiles, :reminder_mode, :string, null: false, default: "daily"
    add_column :profiles, :reminder_interval_minutes, :integer, null: false, default: 90
    add_column :profiles, :reminder_times, :string, null: false, default: "10:00,13:00,16:00"
    add_column :profiles, :meeting_buffer_minutes, :integer, null: false, default: 5
  end
end
