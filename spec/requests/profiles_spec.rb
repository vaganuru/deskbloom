require "rails_helper"

RSpec.describe "Profiles API" do
  describe "GET /api/v1/catalog" do
    it "lists habits and minion stages without a token" do
      get "/api/v1/catalog"
      expect(response).to have_http_status(:ok)
      expect(json["habits"].map { |h| h["kind"] }).to include("water", "stretch")
      expect(json["stages"].last["key"]).to eq("minion")
    end
  end

  describe "POST /api/v1/profile" do
    let(:params) do
      { profile: { name: "Tester 1", workdays: [ 1, 2, 3 ], reminder_time: "11:00" },
        habit: { kind: "stretch", duration_minutes: 2 } }
    end

    it "creates the profile and first habit and returns a device token" do
      expect { post "/api/v1/profile", params: params, as: :json }
        .to change(Profile, :count).by(1).and change(Habit, :count).by(1)

      expect(response).to have_http_status(:created)
      expect(json["device_token"]).to be_present
      expect(json["habit"]).to include("kind" => "stretch", "duration_minutes" => 2)
      expect(json["profile"]["workdays"]).to eq([ 1, 2, 3 ])
      expect(json["minion"]["stage"]).to eq("seed")
    end

    it "uses the habit's default duration when none is given" do
      post "/api/v1/profile", params: { habit: { kind: "walk" } }, as: :json
      expect(json["habit"]["duration_minutes"]).to eq(5)
    end

    it "rejects an unknown habit" do
      post "/api/v1/profile", params: { habit: { kind: "juggling" } }, as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(json["errors"].join).to match(/habit kind/i)
    end

    it "rejects bad working hours" do
      post "/api/v1/profile", params: { profile: { work_start: "18:00", work_end: "08:00" }, habit: { kind: "water" } }, as: :json
      expect(response).to have_http_status(:unprocessable_content)
    end

    it "requires a habit" do
      post "/api/v1/profile", params: { profile: { name: "x" } }, as: :json
      expect(response).to have_http_status(:bad_request)
    end
  end

  describe "with a profile" do
    let(:profile) { create(:profile, :with_habit) }

    it "rejects requests without a valid device token" do
      get "/api/v1/profile"
      expect(response).to have_http_status(:unauthorized)
      get "/api/v1/profile", headers: { "X-Device-Token" => "wrong" }
      expect(response).to have_http_status(:unauthorized)
    end

    it "returns the dashboard" do
      get "/api/v1/profile", headers: auth_headers(profile)
      expect(response).to have_http_status(:ok)
      expect(json.keys).to include("profile", "habit", "minion", "today", "history")
      expect(json["history"]["days"].size).to eq(7)
    end

    it "uses the browser's time zone to decide what today is" do
      travel_to Time.utc(2026, 12, 9, 23, 30) do
        get "/api/v1/profile", headers: auth_headers(profile, zone: "Asia/Kolkata")
        expect(json["today"]["date"]).to eq("2026-12-10")
        get "/api/v1/profile", headers: auth_headers(profile, zone: "Not/AZone")
        expect(json["today"]["date"]).to eq("2026-12-09")
      end
    end

    it "updates settings" do
      patch "/api/v1/profile", params: { profile: { music_enabled: false, snooze_minutes: 30 } },
                               headers: auth_headers(profile), as: :json
      expect(response).to have_http_status(:ok)
      expect(json["profile"]).to include("music_enabled" => false, "snooze_minutes" => 30)
    end

    it "returns errors for invalid settings" do
      patch "/api/v1/profile", params: { profile: { snooze_minutes: 0 } }, headers: auth_headers(profile), as: :json
      expect(response).to have_http_status(:unprocessable_content)
    end

    it "deletes all data" do
      profile
      expect { delete "/api/v1/profile", headers: auth_headers(profile) }.to change(Profile, :count).by(-1)
      expect(response).to have_http_status(:no_content)
    end
  end

  describe "reminder settings" do
    let(:profile) { create(:profile, :with_habit) }

    it "saves 3 daily times or a 90-minute interval or after-meetings" do
      patch "/api/v1/profile", params: { profile: { reminder_mode: "times", reminder_times: %w[09:30 12:30 15:30] } },
                               headers: auth_headers(profile), as: :json
      expect(response).to have_http_status(:ok)
      expect(json["profile"]).to include("reminder_mode" => "times", "reminder_times" => %w[09:30 12:30 15:30])

      patch "/api/v1/profile", params: { profile: { reminder_mode: "interval", reminder_interval_minutes: 90 } },
                               headers: auth_headers(profile), as: :json
      expect(json["profile"]).to include("reminder_mode" => "interval", "reminder_interval_minutes" => 90)

      patch "/api/v1/profile", params: { profile: { reminder_mode: "after_meetings", meeting_buffer_minutes: 10 } },
                               headers: auth_headers(profile), as: :json
      expect(json["profile"]).to include("reminder_mode" => "after_meetings", "meeting_buffer_minutes" => 10)
    end

    it "rejects an unknown mode" do
      patch "/api/v1/profile", params: { profile: { reminder_mode: "hourly" } }, headers: auth_headers(profile), as: :json
      expect(response).to have_http_status(:unprocessable_content)
    end
  end
end
