# Demo profile for local testing: `bin/rails db:seed` prints a device token.
# Paste it into the browser console: localStorage.setItem("mindful-minion-device-token", "<token>")
profile = Profile.create!(name: "Demo")
habit = profile.habits.create!(kind: "water", duration_minutes: 1, growth_points: MinionGrowth::MAX_POINTS - 1)
(1..5).each { |i| habit.check_ins.create!(status: "done", on_date: Date.current - i) }
puts "Demo device token: #{profile.device_token} (one more 'I did it' grows the minion fully)"
