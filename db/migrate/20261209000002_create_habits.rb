class CreateHabits < ActiveRecord::Migration[8.1]
  def change
    create_table :habits do |t|
      t.references :profile, null: false, foreign_key: true
      t.string :kind, null: false
      t.integer :duration_minutes, null: false
      t.boolean :active, null: false, default: true
      t.integer :growth_points, null: false, default: 0
      t.integer :generation, null: false, default: 1
      t.integer :minions_grown, null: false, default: 0
      t.datetime :remind_at
      t.timestamps
    end
    add_index :habits, [ :profile_id, :active ]
  end
end
