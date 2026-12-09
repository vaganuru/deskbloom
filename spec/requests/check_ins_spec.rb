require "rails_helper"

RSpec.describe "Check-ins API" do
  let(:profile) { create(:profile, :with_habit) }
  let(:habit) { profile.active_habit }
  let(:headers) { auth_headers(profile) }

  before { travel_to(Time.utc(2026, 12, 9, 12)) } # a Wednesday
  after { travel_back }

  it "grows the minion on 'I did it'" do
    post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
    expect(response).to have_http_status(:created)
    expect(json).to include("leveled_up" => true, "reached_max" => false)
    expect(json["minion"]["stage"]).to eq("sprout")
    expect(json["today"]["done_count"]).to eq(1)
  end

  it "celebrates when every reminder of the day is done" do
    create_list(:check_in, profile.daily_goal - 1, habit: habit, on_date: Date.new(2026, 12, 9), created_at: 2.hours.ago)
    post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
    expect(json).to include("reached_max" => true)
    expect(json["minion"]["max"]).to be true
    expect(json["today"]["complete"]).to be true
    expect(json["habit"]["minions_grown"]).to eq(1)

    post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
    expect(response).to have_http_status(:unprocessable_content)
    expect(json["errors"].first).to match(/fully grown for today/)
  end

  it "skips the day with an optional note" do
    post "/api/v1/check_ins", params: { status: "skipped", note: "Not interested today" }, headers: headers, as: :json
    expect(response).to have_http_status(:created)
    expect(json["today"]["skipped"]).to be true
    expect(json["minion"]["done"]).to eq(0)

    post "/api/v1/check_ins", params: { status: "skipped" }, headers: headers, as: :json
    expect(response).to have_http_status(:unprocessable_content)
  end

  it "rejects an unknown status" do
    post "/api/v1/check_ins", params: { status: "maybe" }, headers: headers, as: :json
    expect(response).to have_http_status(:unprocessable_content)
  end

  it "returns 404 when there is no active habit" do
    habit.update!(active: false)
    post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
    expect(response).to have_http_status(:not_found)
  end

  it "adds a reflection note" do
    check_in = create(:check_in, habit: habit, status: "skipped")
    patch "/api/v1/check_ins/#{check_in.id}", params: { note: "Back-to-back calls" }, headers: headers, as: :json
    expect(response).to have_http_status(:ok)
    expect(check_in.reload.note).to eq("Back-to-back calls")
  end

  it "rejects a too-long note" do
    check_in = create(:check_in, habit: habit)
    patch "/api/v1/check_ins/#{check_in.id}", params: { note: "x" * 501 }, headers: headers, as: :json
    expect(response).to have_http_status(:unprocessable_content)
  end

  it "cannot touch another device's check-ins" do
    other = create(:check_in)
    patch "/api/v1/check_ins/#{other.id}", params: { note: "hi" }, headers: headers, as: :json
    expect(response).to have_http_status(:not_found)
  end

  it "lists recent check-ins" do
    create_list(:check_in, 2, habit: habit)
    get "/api/v1/check_ins", headers: headers
    expect(json["check_ins"].size).to eq(2)
  end

  it "grows with every reminder, then rests after 'Not today'" do
    3.times do
      post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
      travel 1.hour
    end
    expect(json["today"]).to include("done_count" => 3, "goal" => 7, "checked_in" => true, "complete" => false)
    expect(json["minion"]["stage"]).to eq("sapling")

    post "/api/v1/check_ins", params: { status: "skipped" }, headers: headers, as: :json
    expect(response).to have_http_status(:created)

    post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
    expect(response).to have_http_status(:unprocessable_content)
    expect(json["errors"].first).to match(/resting today/)
  end

  it "keeps the next break closed until the reminder interval has passed" do
    profile.update!(reminder_interval_minutes: 45)
    post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
    expect(json["today"]["next_break_at"]).to eq("2026-12-09T12:45:00Z")

    travel 44.minutes
    post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
    expect(response).to have_http_status(:unprocessable_content)
    expect(json["errors"].first).to eq("Pip is still growing from your last break. Your next break opens at 12:45.")

    travel 1.minute
    get "/api/v1/profile", headers: headers
    expect(json["today"]["next_break_at"]).to be_nil
    post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
    expect(response).to have_http_status(:created)
    expect(json["today"]["done_count"]).to eq(2)
  end

  it "times the wait from the pretend clock in test mode" do
    pretend = { "X-Test-Time" => "2026-12-09T15:00:00Z" }
    post "/api/v1/check_ins", params: { status: "done" }, headers: headers.merge(pretend), as: :json
    expect(json["today"]["next_break_at"]).to eq("2026-12-09T16:00:00Z")
  end

  it "lets testers shorten the wait to a minute in test mode" do
    profile.update!(test_wait_minutes: 1)
    post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
    expect(json["today"]["next_break_at"]).to eq("2026-12-09T12:01:00Z")
    expect(json["profile"]).to include("break_wait_minutes" => 1, "test_wait_minutes" => 1)

    travel 1.minute
    post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
    expect(response).to have_http_status(:created)
  end

  it "ignores the short test wait when test mode is off" do
    profile.update!(test_wait_minutes: 1)
    allow(TestMode).to receive(:enabled?).and_return(false)
    post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
    expect(json["today"]["next_break_at"]).to eq("2026-12-09T13:00:00Z")
    expect(json["profile"]["test_wait_minutes"]).to be_nil
  end

  it "is closed on days off" do
    travel_to(Time.utc(2026, 12, 12, 12)) # Saturday
    post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
    expect(response).to have_http_status(:unprocessable_content)
    expect(json["errors"].first).to match(/day off/)
  end
end
