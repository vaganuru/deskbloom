# Remember how long each break was, so reports can add up active minutes.
class AddDurationToCheckIns < ActiveRecord::Migration[8.1]
  def change
    add_column :check_ins, :duration_minutes, :integer, null: false, default: 0
  end
end
