require "rails_helper"

RSpec.describe "Test mode" do
  let(:profile) { create(:profile, :with_habit, created_at: Time.utc(2026, 12, 9, 8)) }
  let(:habit) { profile.active_habit }

  before { travel_to(Time.utc(2026, 12, 9, 12)) } # Wednesday
  after { travel_back }

  def headers(time = nil)
    auth_headers(profile).merge(time ? { "X-Test-Time" => time } : {})
  end

  it "is announced in the catalog" do
    get "/api/v1/catalog"
    expect(json["test_mode"]).to be true
  end

  it "pretends it is another day: check-ins land on that day" do
    post "/api/v1/check_ins", params: { status: "done" }, headers: headers("2026-12-14T10:15:00Z"), as: :json # Monday
    expect(response).to have_http_status(:created)
    expect(json["today"]["date"]).to eq("2026-12-14")
    expect(habit.check_ins.last.on_date).to eq(Date.new(2026, 12, 14))
  end

  it "pretends it is the weekend" do
    post "/api/v1/check_ins", params: { status: "done" }, headers: headers("2026-12-12T10:00:00Z"), as: :json
    expect(json["errors"].first).to match(/day off/)
  end

  it "checks reminders against the simulated time" do
    post "/api/v1/habit/reminder", params: { remind_at: "2026-12-15T10:00:00Z" }, headers: headers("2026-12-14T16:00:00Z"), as: :json
    expect(response).to have_http_status(:created)
  end

  it "ignores a broken simulated time" do
    get "/api/v1/profile", headers: headers("not a time")
    expect(json["today"]["date"]).to eq("2026-12-09")
  end

  it "ignores the simulated time when test mode is off" do
    allow(TestMode).to receive(:enabled?).and_return(false)
    get "/api/v1/profile", headers: headers("2026-12-14T10:00:00Z")
    expect(json["today"]["date"]).to eq("2026-12-09")
    post "/api/v1/test_mode/sample_history", headers: headers
    expect(response).to have_http_status(:not_found)
  end

  it "adds sample history for past workdays and backdates the profile" do
    post "/api/v1/test_mode/sample_history", params: { days: 30 }, headers: headers, as: :json
    expect(response).to have_http_status(:ok)
    expect(json["sample_days"]).to eq(22) # Mon 9 Nov to Tue 8 Dec, workdays only
    expect(profile.check_ins.where(on_date: Date.new(2026, 12, 9))).to be_empty
    expect(profile.check_ins.where(on_date: Date.new(2026, 12, 6))).to be_empty # Sunday
    expect(profile.reload.created_at.to_date).to eq(Date.new(2026, 11, 9))

    get "/api/v1/report", params: { period: "month" }, headers: headers
    expect(json["totals"]["breaks"]).to be > 0
    expect(json["consistency"]["workdays"]).to be > 15

    post "/api/v1/test_mode/sample_history", params: { days: 30 }, headers: headers, as: :json
    expect(json["sample_days"]).to eq(0) # never overwrites days that already have answers
  end

  it "resets today so the same day can be tested again" do
    create_list(:check_in, 3, habit: habit, on_date: Date.new(2026, 12, 9))
    create(:check_in, habit: habit, on_date: Date.new(2026, 12, 8))
    habit.update!(remind_at: 1.day.from_now)
    delete "/api/v1/test_mode/today", headers: headers
    expect(response).to have_http_status(:ok)
    expect(json["today"]["done_count"]).to eq(0)
    expect(profile.check_ins.count).to eq(1)
    expect(habit.reload.remind_at).to be_nil
  end
end

RSpec.describe TestMode do
  it "is on in development and test, and in production only when asked" do
    expect(described_class).to be_enabled
    allow(Rails.env).to receive(:local?).and_return(false)
    expect(described_class).not_to be_enabled
    ENV["ENABLE_TEST_MODE"] = "1"
    expect(described_class).to be_enabled
  ensure
    ENV.delete("ENABLE_TEST_MODE")
  end
end
