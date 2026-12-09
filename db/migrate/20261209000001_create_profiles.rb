class CreateProfiles < ActiveRecord::Migration[8.1]
  def change
    create_table :profiles do |t|
      t.string :device_token, null: false
      t.string :name
      t.string :companion_name, null: false, default: "Pip"
      t.string :work_start, null: false, default: "09:00"
      t.string :work_end, null: false, default: "17:00"
      t.string :workdays, null: false, default: "1,2,3,4,5"
      t.string :reminder_time, null: false, default: "10:00"
      t.integer :snooze_minutes, null: false, default: 15
      t.boolean :music_enabled, null: false, default: true
      t.timestamps
    end
    add_index :profiles, :device_token, unique: true
  end
end
