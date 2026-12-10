module Api
  module V1
    class ProfilesController < BaseController
      skip_before_action :authenticate_device!, only: :create

      # Onboarding: creates the profile and the first habit in one step.
      def create
        profile = Profile.new(profile_params)
        kind = params.require(:habit).fetch(:kind, nil)
        duration = params[:habit][:duration_minutes].presence || HabitCatalog::HABITS.dig(kind, :default_duration)
        habit = profile.habits.build(kind: kind, duration_minutes: duration, selected_on: today)

        if profile.valid? & habit.valid?
          profile.save!
          @current_profile = profile
          render json: dashboard_json.merge(device_token: profile.device_token), status: :created
        else
          render json: { errors: profile.errors.full_messages + habit.errors.full_messages.map { |m| "Habit #{m.downcase}" } },
                 status: :unprocessable_content
        end
      end

      def show
        render json: dashboard_json
      end

      def update
        if current_profile.update(profile_params)
          render json: dashboard_json
        else
          render_errors(current_profile)
        end
      end

      def destroy
        current_profile.destroy!
        head :no_content
      end

      private

      def profile_params
        permitted = params.fetch(:profile, {}).permit(:name, :companion_name, :work_start, :work_end, :snooze_minutes,
                                                      :music_enabled, :sounds_enabled, :reminder_interval_minutes,
                                                      :remind_after_meetings, :meeting_buffer_minutes, :test_wait_minutes,
                                                      :quiet_start, :quiet_end, workdays: [], mix_kinds: [])
        permitted[:workdays] = permitted[:workdays].join(",") if permitted[:workdays].is_a?(Array)
        permitted[:mix_kinds] = permitted[:mix_kinds].join(",") if permitted[:mix_kinds].is_a?(Array)
        %i[quiet_start quiet_end].each { |key| permitted[key] = permitted[key].presence if permitted.key?(key) }
        permitted.delete(:test_wait_minutes) unless TestMode.enabled?
        permitted
      end
    end
  end
end
