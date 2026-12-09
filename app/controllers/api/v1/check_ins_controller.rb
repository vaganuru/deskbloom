module Api
  module V1
    class CheckInsController < BaseController
      def index
        check_ins = current_profile.check_ins.order(created_at: :desc).limit(50)
        render json: { check_ins: check_ins }
      end

      # "I did it" (status: done) or "Not today" (status: skipped).
      # Only on workdays, and only one answer per day, so progress shows real days.
      def create
        status = params.require(:status)
        error = check_in_blocker
        return render json: { errors: [ error ] }, status: :unprocessable_content if error

        result = CheckInRecorder.new(current_habit, today: today).call(status: status, note: params[:note])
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

      def check_in_blocker
        return "Today is your day off. Pip is resting too." unless current_profile.workday?(today)
        "You've already checked in today. See you on your next workday!" if current_profile.checked_in_on?(today)
      end
    end
  end
end
