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

    it "switches habit, keeps old check-ins and carries the minion's growth over" do
      habit.update!(growth_points: 4)
      create(:check_in, habit: habit, on_date: Date.new(2026, 12, 8))

      patch "/api/v1/habit", params: { habit: { kind: "walk" } }, headers: headers, as: :json

      expect(response).to have_http_status(:ok)
      expect(json["habit"]).to include("kind" => "walk", "duration_minutes" => 5)
      expect(json["minion"]["points"]).to eq(4)
      expect(habit.reload).not_to be_active
      expect(habit.check_ins.count).to eq(1)
    end

    it "keeps one habit per day: no switching after today's check-in" do
      create(:check_in, habit: habit, on_date: Date.new(2026, 12, 9))
      patch "/api/v1/habit", params: { habit: { kind: "walk" } }, headers: headers, as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(json["errors"].first).to match(/next workday/)
      expect(habit.reload).to be_active

      patch "/api/v1/habit", params: { habit: { duration_minutes: 2 } }, headers: headers, as: :json
      expect(response).to have_http_status(:ok)
    end

    it "rejects switching to an unknown habit" do
      patch "/api/v1/habit", params: { habit: { kind: "juggling" } }, headers: headers, as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(habit.reload).to be_active
    end
  end

  describe "POST /api/v1/habit/harvest" do
    it "plants a new seed after the minion is fully grown" do
      habit.update!(growth_points: MinionGrowth::MAX_POINTS)
      post "/api/v1/habit/harvest", headers: headers
      expect(response).to have_http_status(:ok)
      expect(json["habit"]).to include("generation" => 2, "minions_grown" => 1)
      expect(json["minion"]["stage"]).to eq("seed")
    end

    it "refuses while the minion is still growing" do
      post "/api/v1/habit/harvest", headers: headers
      expect(response).to have_http_status(:unprocessable_content)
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
