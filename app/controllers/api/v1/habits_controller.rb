module Api
  module V1
    class HabitsController < BaseController
      # Change duration (DISCO-39) or switch to another habit (DISCO-38).
      # Switching keeps the old habit and its check-ins; the minion's growth carries over.
      def update
        attrs = params.require(:habit).permit(:kind, :duration_minutes)
        habit = current_habit

        switching = attrs[:kind].present? && attrs[:kind] != habit.kind
        if switching && current_profile.checked_in_on?(today)
          return render json: { errors: [ "You already checked in today. You can switch your habit on your next workday." ] },
                        status: :unprocessable_content
        end

        if switching
          Habit.transaction do
            habit.update!(active: false)
            current_profile.habits.create!(
              kind: attrs[:kind],
              duration_minutes: attrs[:duration_minutes].presence || HabitCatalog::HABITS.dig(attrs[:kind], :default_duration),
              growth_points: habit.growth_points,
              generation: habit.generation,
              minions_grown: habit.minions_grown
            )
          end
          render json: dashboard_json
        elsif habit.update(attrs.except(:kind))
          render json: dashboard_json
        else
          render_errors(habit)
        end
      rescue ActiveRecord::RecordInvalid => e
        render_errors(e.record)
      end

      # After the minion is fully grown, plant a new seed and count the grown minion.
      def harvest
        habit = current_habit
        unless habit.minion.max?
          return render json: { errors: [ "Your minion is still growing" ] }, status: :unprocessable_content
        end

        habit.update!(growth_points: 0, generation: habit.generation + 1, minions_grown: habit.minions_grown + 1)
        render json: dashboard_json
      end
    end
  end
end
