module Api
  module V1
    # "Remind me tomorrow" after skipping a day. The browser shows the notification.
    class RemindersController < BaseController
      def create
        remind_at = Time.zone.parse(params.require(:remind_at).to_s)
        if remind_at.nil? || remind_at <= now || remind_at > now + 7.days
          return render json: { errors: [ Lingo.t("Reminder time must be within the next 7 days") ] }, status: :unprocessable_content
        end

        unless current_profile.workday?(remind_at.to_date)
          return render json: { errors: [ Lingo.t("Reminders are only for your workdays") ] }, status: :unprocessable_content
        end

        current_habit.update!(remind_at: remind_at)
        render json: dashboard_json, status: :created
      rescue ArgumentError
        render json: { errors: [ Lingo.t("Reminder time is not a valid date") ] }, status: :unprocessable_content
      end

      def destroy
        current_habit.update!(remind_at: nil)
        render json: dashboard_json
      end
    end
  end
end
