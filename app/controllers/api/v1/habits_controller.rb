module Api
  module V1
    class HabitsController < BaseController
      # Change duration (DISCO-39) or switch to another habit (DISCO-38).
      # Switching keeps the old habit and its check-ins, and the count of grown minions.
      def update
        attrs = params.require(:habit).permit(:kind, :duration_minutes)
        habit = current_habit

        # A habit stays for the day it was picked; it can be changed from the next day on.
        switching = attrs[:kind].present? && attrs[:kind] != habit.kind
        if switching && habit.picked_on?(today)
          return render json: { errors: [ Lingo.t("You picked {habit} today. You can change your habit tomorrow.", habit: habit.details[:title]) ] },
                        status: :unprocessable_content
        end

        if switching
          Habit.transaction do
            habit.update!(active: false)
            current_profile.habits.create!(
              kind: attrs[:kind],
              duration_minutes: attrs[:duration_minutes].presence || HabitCatalog::HABITS.dig(attrs[:kind], :default_duration),
              minions_grown: habit.minions_grown,
              selected_on: today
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
    end
  end
end
