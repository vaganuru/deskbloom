# Test mode only: a short wait between breaks (1, 2 or 5 minutes), so testers
# don't have to wait a full reminder interval to try the next "I did it".
class AddTestWaitToProfiles < ActiveRecord::Migration[8.1]
  def change
    add_column :profiles, :test_wait_minutes, :integer
  end
end
