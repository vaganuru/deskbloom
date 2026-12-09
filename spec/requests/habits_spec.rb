require "rails_helper"

RSpec.describe "Habits API" do
  let(:profile) { create(:profile, :with_habit) }
  let(:habit) { profile.active_habit }
  let(:headers) { auth_headers(profile) }

  before { travel_to(Time.utc(2026, 12, 9, 12)) } # a Wednesday
  after { travel_back }

  describe "PATCH /api/v1/habit" do
    it "changes the duration" do
      patch "/api/v1/habit", params: { habit: { duration_minutes: 3 } }, headers: headers, as: :json
      expect(response).to have_http_status(:ok)
      expect(json["habit"]["duration_minutes"]).to eq(3)
    end

    it "rejects an invalid duration" do
      patch "/api/v1/habit", params: { habit: { duration_minutes: 0 } }, headers: headers, as: :json
      expect(response).to have_http_status(:unprocessable_content)
    end

    it "switches habit, keeps old check-ins and the count of grown minions" do
      habit.update!(minions_grown: 4)
      create(:check_in, habit: habit, on_date: Date.new(2026, 12, 8))

      patch "/api/v1/habit", params: { habit: { kind: "walk" } }, headers: headers, as: :json

      expect(response).to have_http_status(:ok)
      expect(json["habit"]).to include("kind" => "walk", "duration_minutes" => 5)
      expect(json["habit"]["minions_grown"]).to eq(4)
      expect(habit.reload).not_to be_active
      expect(habit.check_ins.count).to eq(1)
    end

    it "keeps a habit for the day it was picked, then allows a change the next day" do
      habit.update!(selected_on: Date.new(2026, 12, 9))
      patch "/api/v1/habit", params: { habit: { kind: "walk" } }, headers: headers, as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(json["errors"].first).to eq("You picked Drink water today. You can change your habit tomorrow.")

      get "/api/v1/profile", headers: headers
      expect(json["today"]["habit_locked"]).to be true

      patch "/api/v1/habit", params: { habit: { duration_minutes: 2 } }, headers: headers, as: :json
      expect(response).to have_http_status(:ok) # duration can still change

      travel_to(Time.utc(2026, 12, 10, 12))
      patch "/api/v1/habit", params: { habit: { kind: "walk" } }, headers: headers, as: :json
      expect(response).to have_http_status(:ok)
      expect(json["habit"]["kind"]).to eq("walk")
      expect(json["today"]["habit_locked"]).to be true # the new habit is now fixed for today
      expect(profile.active_habit.selected_on).to eq(Date.new(2026, 12, 10))
    end

    it "allows switching habit after today's breaks and keeps today's growth" do
      create_list(:check_in, 3, habit: habit, on_date: Date.new(2026, 12, 9), created_at: 2.hours.ago)
      patch "/api/v1/habit", params: { habit: { kind: "walk" } }, headers: headers, as: :json
      expect(response).to have_http_status(:ok)
      expect(json["habit"]["kind"]).to eq("walk")
      expect(json["today"]["done_count"]).to eq(3)
      expect(json["minion"]["stage"]).to eq("sapling")

      post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
      expect(json["today"]["done_count"]).to eq(4)
      expect(json["minion"]["stage"]).to eq("blossom")
    end

    it "rejects switching to an unknown habit" do
      patch "/api/v1/habit", params: { habit: { kind: "juggling" } }, headers: headers, as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(habit.reload).to be_active
    end
  end

  describe "reminders" do
    it "schedules a reminder for tomorrow" do
      tomorrow = 1.day.from_now.change(hour: 10)
      post "/api/v1/habit/reminder", params: { remind_at: tomorrow.iso8601 }, headers: headers, as: :json
      expect(response).to have_http_status(:created)
      expect(Time.zone.parse(json["habit"]["remind_at"])).to be_within(1.second).of(tomorrow)
    end

    it "rejects times in the past, too far ahead, or not a date" do
      [ 1.hour.ago.iso8601, 8.days.from_now.iso8601, "not a date", "2026-13-45T99:00" ].each do |value|
        post "/api/v1/habit/reminder", params: { remind_at: value }, headers: headers, as: :json
        expect(response).to have_http_status(:unprocessable_content), "expected #{value} to be rejected"
      end
    end

    it "only reminds on workdays" do
      saturday = Time.utc(2026, 12, 12, 10)
      post "/api/v1/habit/reminder", params: { remind_at: saturday.iso8601 }, headers: headers, as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(json["errors"].first).to match(/workdays/)
    end

    it "cancels a reminder" do
      habit.update!(remind_at: 1.day.from_now)
      delete "/api/v1/habit/reminder", headers: headers
      expect(response).to have_http_status(:ok)
      expect(habit.reload.remind_at).to be_nil
    end
  end
end
