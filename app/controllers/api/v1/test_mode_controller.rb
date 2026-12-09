module Api
  module V1
    # Tools for trying the app across many days. Only available when TestMode is enabled.
    class TestModeController < BaseController
      before_action { head :not_found unless TestMode.enabled? }

      NOTES = [ "Back-to-back meetings", "Deadline day", "Felt tired", "Forgot, sorry Pip" ].freeze

      # Fills past workdays (that have no answers yet) with a realistic mix of
      # full days, partial days and rest days, so reports have something to show.
      def sample_history
        days = params.fetch(:days, 30).to_i.clamp(1, 90)
        habit = current_habit
        goal = current_profile.daily_goal
        random = Random.new(current_profile.id + days)
        created = 0

        ((today - days)...today).each do |date|
          next unless current_profile.workday?(date)
          next if current_profile.check_ins.exists?(on_date: date)

          roll = random.rand
          if roll < 0.15
            habit.check_ins.create!(status: "skipped", on_date: date, note: NOTES.sample(random: random))
          else
            count = roll < 0.55 ? goal : random.rand(1...goal.clamp(2, nil))
            count.times { habit.check_ins.create!(status: "done", on_date: date, duration_minutes: habit.duration_minutes) }
            habit.increment!(:minions_grown) if count >= goal
          end
          created += 1
        end

        first_day = today - days
        current_profile.update_columns(created_at: first_day.beginning_of_day) if current_profile.created_at.to_date > first_day
        render json: dashboard_json.merge(sample_days: created)
      end

      # Clears today's answers so the same day can be tested again.
      def reset_today
        current_profile.check_ins.where(on_date: today).destroy_all
        current_habit.update!(remind_at: nil)
        render json: dashboard_json
      end
    end
  end
end
