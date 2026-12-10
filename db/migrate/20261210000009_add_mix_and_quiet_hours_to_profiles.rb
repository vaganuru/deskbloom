# Friendlier days: a daily mix of habits that take turns, and quiet hours with no reminders.
class AddMixAndQuietHoursToProfiles < ActiveRecord::Migration[8.1]
  def change
    add_column :profiles, :mix_kinds, :string, null: false, default: ""
    add_column :profiles, :quiet_start, :string
    add_column :profiles, :quiet_end, :string
  end
end
