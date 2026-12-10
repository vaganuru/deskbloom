module Api
  module V1
    # Every request after onboarding identifies the device with an X-Device-Token header.
    # No passwords, no personal data: the token lives in the browser's localStorage.
    class BaseController < ApplicationController
      before_action :authenticate_device!

      private

      def current_profile
        @current_profile
      end

      def current_habit
        @current_habit ||= current_profile.active_habit || raise(ActiveRecord::RecordNotFound)
      end

      def authenticate_device!
        token = request.headers["X-Device-Token"].to_s
        @current_profile = Profile.find_by(device_token: token) if token.present?
        render json: { error: Lingo.t("Unknown device. Please set up Pip again.") }, status: :unauthorized unless @current_profile
      end

      # The dashboard shows the habit for the next break (the daily mix takes turns),
      # while the main habit keeps the count of grown days and the "remind me" time.
      def dashboard_json
        main = current_profile.active_habit
        habit = current_profile.current_habit(today)
        history = WeekHistory.new(current_profile, main, today: today)
        todays = habit ? current_profile.check_ins.where(on_date: today) : CheckIn.none
        done = todays.done.count
        goal = current_profile.daily_goal
        {
          profile: current_profile.as_json,
          habit: habit && habit.as_json.merge(main && { minions_grown: main.minions_grown, remind_at: main.remind_at&.iso8601 }),
          main_habit: main&.as_json,
          rotation: current_profile.rotation.map { |h| { kind: h.kind, title: h.details[:title], emoji: h.details[:emoji] } },
          minion: habit && MinionGrowth.new(done, goal).as_json,
          today: {
            date: today.iso8601,
            workday: current_profile.workday?(today),
            done_count: done,
            goal: goal,
            complete: done >= goal,
            checked_in: current_profile.checked_in_on?(today),
            habit_locked: main.present? && main.picked_on?(today),
            skipped: todays.skipped.exists?,
            next_break_at: current_profile.next_break_at(today, now)&.iso8601
          },
          history: history.summary,
          orchard: Orchard.new(current_profile).as_json
        }
      end
    end
  end
end
