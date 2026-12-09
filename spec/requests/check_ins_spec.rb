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

  it "celebrates when the minion is fully grown" do
    habit.update!(growth_points: MinionGrowth::MAX_POINTS - 1)
    post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
    expect(json).to include("reached_max" => true)
    expect(json["minion"]["max"]).to be true
  end

  it "skips the day with an optional note" do
    post "/api/v1/check_ins", params: { status: "skipped", note: "Not interested today" }, headers: headers, as: :json
    expect(response).to have_http_status(:created)
    expect(json["today"]["skipped"]).to be true
    expect(json["minion"]["points"]).to eq(0)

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

  it "allows only one answer per day" do
    post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
    expect(json["today"]["checked_in"]).to be true

    %w[done skipped].each do |status|
      post "/api/v1/check_ins", params: { status: status }, headers: headers, as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(json["errors"].first).to match(/already checked in today/)
    end
    expect(habit.reload.growth_points).to eq(1)
  end

  it "is closed on days off" do
    travel_to(Time.utc(2026, 12, 12, 12)) # Saturday
    post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
    expect(response).to have_http_status(:unprocessable_content)
    expect(json["errors"].first).to match(/day off/)
  end
end
