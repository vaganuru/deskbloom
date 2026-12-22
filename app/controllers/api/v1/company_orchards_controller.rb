module Api
  module V1
    # The company page, opened with the company's private key (X-Company-Key header).
    class CompanyOrchardsController < ApplicationController
      before_action :authenticate_company!

      def show
        @company.teams.each { |team| CloseOrchardWeeks.new(team, now).call }
        render json: CompanyOrchards.new(@company, now)
      end

      def create_team
        team = @company.teams.build(params.permit(:name, :time_zone))
        return render_errors(team) unless team.save

        render json: CompanyOrchards.new(@company, now), status: :created
      end

      private

      def authenticate_company!
        @company = Company.find_by_key(request.headers["X-Company-Key"])
        render json: { error: Lingo.t("This company link does not work.") }, status: :unauthorized unless @company
      end
    end
  end
end
