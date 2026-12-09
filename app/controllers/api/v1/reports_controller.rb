module Api
  module V1
    # GET /api/v1/report?period=day|week|month
    class ReportsController < BaseController
      def show
        render json: HabitReport.new(current_profile, period: params[:period].to_s, today: today)
      end
    end
  end
end
