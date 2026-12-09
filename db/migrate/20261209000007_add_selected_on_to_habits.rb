# The day a habit was picked. A habit stays for the rest of that day; the user can
# change it in Settings from the next day on.
class AddSelectedOnToHabits < ActiveRecord::Migration[8.1]
  def up
    add_column :habits, :selected_on, :date
    execute "UPDATE habits SET selected_on = DATE(created_at)"
  end

  def down
    remove_column :habits, :selected_on
  end
end
