module Api
  module V1
    # The shared orchard, for a device that has joined a team (X-Orchard-Code header).
    class TeamOrchardsController < ApplicationController
      before_action :authenticate_member!, except: %i[invite join]
      before_action :find_invited_team, only: %i[invite join]

      # The team's name, for "Join the Support team orchard?".
      def invite
        render json: { team: @team.name }
      end

      def join
        code = @team.join!
        render json: orchard_json.merge(member_code: code), status: :created
      end

      def show
        CloseOrchardWeeks.new(@team, now).call
        render json: orchard_json
      end

      # One number for the week. Sending it again replaces it, so a retry is harmless.
      def weekly_number
        return render_error(Lingo.t("This orchard opens when 5 people have joined."), :conflict) unless @team.opened

        week = @team.week.open_weeks(now).find { |start| start.iso8601 == params[:week_start] }
        return render_error(Lingo.t("This week is already closed."), :conflict) unless week

        number = @member.weekly_numbers.find_or_initialize_by(week_start: week)
        number.breaks = params[:breaks]
        number.save ? head(:no_content) : render_errors(number)
      end

      def leave
        @member.destroy!
        head :no_content
      end

      private

      def authenticate_member!
        @member = TeamMember.find_by_code(request.headers["X-Orchard-Code"])
        return @team = @member.team if @member

        render_error(Lingo.t("This device is not in a team orchard."), :unauthorized)
      end

      def find_invited_team
        @team = Team.find_by!(invite_code: params.require(:invite_code).to_s)
      end

      def orchard_json
        TeamOrchard.new(@team, now).as_json
      end

      def render_error(message, status)
        render json: { error: message }, status: status
      end
    end
  end
end
