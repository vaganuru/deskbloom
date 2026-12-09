class CreateCheckIns < ActiveRecord::Migration[8.1]
  def change
    create_table :check_ins do |t|
      t.references :habit, null: false, foreign_key: true
      t.date :on_date, null: false
      t.string :status, null: false
      t.text :note
      t.timestamps
    end
    add_index :check_ins, [ :habit_id, :on_date ]
  end
end
