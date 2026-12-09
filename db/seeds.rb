# Demo profile for local testing: `bin/rails db:seed` prints a device token.
# Paste it into the browser console: localStorage.setItem("mindful-minion-device-token", "<token>")
# Today's minion is one "I did it" away from fully grown, so you can see the celebration.
profile = Profile.create!(name: "Demo", workdays: "0,1,2,3,4,5,6")
habit = profile.habits.create!(kind: "water", duration_minutes: 1)
(profile.daily_goal - 1).times { habit.check_ins.create!(status: "done", on_date: Date.current, duration_minutes: 1) }
(1..5).each { |i| profile.daily_goal.times { habit.check_ins.create!(status: "done", on_date: Date.current - i, duration_minutes: 1) } }
puts "Demo device token: #{profile.device_token}"
