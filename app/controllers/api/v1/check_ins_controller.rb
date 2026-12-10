module Api
  module V1
    class CheckInsController < BaseController
      def index
        check_ins = current_profile.check_ins.order(created_at: :desc).limit(50)
        render json: { check_ins: check_ins }
      end

      # "I did it" (status: done) or "Not today" (status: skipped).
      # Only on workdays: one "I did it" per reminder interval until the daily goal, or one "Not today".
      def create
        status = params.require(:status)
        error = check_in_blocker(status)
        return render json: { errors: [ error ] }, status: :unprocessable_content if error

        habit = current_profile.current_habit(today) || current_habit
        result = CheckInRecorder.new(habit, today: today, goal: current_profile.daily_goal, at: now).call(status: status, note: params[:note])
        if result.success?
          render json: dashboard_json.merge(
            check_in: result.check_in,
            leveled_up: result.leveled_up,
            reached_max: result.reached_max
          ), status: :created
        else
          render_errors(result.check_in)
        end
      end

      # Reflection note: "Want to write down why?" (DISCO-34)
      def update
        check_in = current_profile.check_ins.find(params[:id])
        if check_in.update(note: params.require(:note))
          render json: { check_in: check_in }
        else
          render_errors(check_in)
        end
      end

      private

      def check_in_blocker(status)
        return Lingo.t("Today is your day off. Pip is resting too.") unless current_profile.workday?(today)

        todays = current_profile.check_ins.where(on_date: today)
        return Lingo.t("You're resting today. See you on your next workday!") if todays.skipped.exists?
        return unless status == "done"
        return Lingo.t("Pip is fully grown for today. See you on your next workday!") if todays.done.count >= current_profile.daily_goal

        opens = current_profile.next_break_at(today, now)
        Lingo.t("Pip is still growing from your last break. Your next break opens at {time}.", time: opens.in_time_zone.strftime("%H:%M")) if opens
      end
    end
  end
end
