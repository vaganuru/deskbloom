module Api
  module V1
    class CheckInsController < BaseController
      def index
        check_ins = current_profile.check_ins.order(created_at: :desc).limit(50)
        render json: { check_ins: check_ins }
      end

      # "I did it" (status: done) or "Not today" (status: skipped).
      def create
        status = params.require(:status)
        if status == "skipped" && current_habit.check_ins.skipped.exists?(on_date: today)
          return render json: { errors: [ "Today is already skipped" ] }, status: :unprocessable_content
        end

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
    end
  end
end
