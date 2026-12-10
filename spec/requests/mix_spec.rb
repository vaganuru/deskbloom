require "rails_helper"

RSpec.describe "Daily mix, quiet hours and the seated stretch" do
  let(:profile) { create(:profile, :with_habit) }
  let(:headers) { auth_headers(profile) }

  before { travel_to(Time.utc(2026, 12, 9, 10)) }
  after { travel_back }

  it "sets the mix and quiet hours in the profile" do
    patch "/api/v1/profile", params: { profile: { mix_kinds: %w[stretch seated_stretch], quiet_start: "12:00", quiet_end: "13:00" } },
                             headers: headers, as: :json
    expect(response).to have_http_status(:ok)
    expect(json["profile"]).to include("mix_kinds" => %w[stretch seated_stretch], "quiet_start" => "12:00", "quiet_end" => "13:00")
    expect(json["rotation"].map { |h| h["kind"] }).to eq(%w[water stretch seated_stretch])
    expect(json["profile"]["reminder_slots"]).not_to include("12:00")

    patch "/api/v1/profile", params: { profile: { mix_kinds: [], quiet_start: "", quiet_end: "" } }, headers: headers, as: :json
    expect(json["profile"]).to include("mix_kinds" => [], "quiet_start" => nil, "quiet_end" => nil)
  end

  it "moves on to the next habit of the mix after each break, and counts the day on the main habit" do
    profile.update!(mix_kinds: "seated_stretch", work_start: "09:00", work_end: "12:00") # 2 breaks a day
    get "/api/v1/profile", headers: headers
    expect(json["habit"]["kind"]).to eq("water")

    post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
    expect(json["habit"]).to include("kind" => "seated_stretch", "title" => "Seated stretch")
    expect(json["main_habit"]["kind"]).to eq("water")

    travel 2.hours
    post "/api/v1/check_ins", params: { status: "done" }, headers: headers, as: :json
    expect(json["reached_max"]).to be true
    expect(profile.check_ins.done.map { |c| c.habit.kind }).to match_array(%w[water seated_stretch])
    expect(profile.active_habit.reload.minions_grown).to eq(1)
    expect(json["habit"]["minions_grown"]).to eq(1)
  end

  it "counts seated stretches as stretches in the report" do
    seated = create(:habit, profile: profile, kind: "seated_stretch", duration_minutes: 2, active: false)
    create(:check_in, habit: seated, on_date: Date.new(2026, 12, 9))
    get "/api/v1/report?period=day", headers: headers
    expect(json["wellbeing"]["physical"]).to include("stretches" => 1, "active_minutes" => 2)
  end
end

RSpec.describe "Languages" do
  let(:profile) { create(:profile, :with_habit) }

  before { travel_to(Time.utc(2026, 12, 9, 10)) }
  after { travel_back }

  it "answers in the language the app asks for" do
    get "/api/v1/catalog", headers: { "X-Language" => "fr" }
    water = json["habits"].find { |h| h["kind"] == "water" }
    expect(water).to include("title" => "Boire de l'eau")
    expect(json["habits"].find { |h| h["kind"] == "stretch" }["steps"].first).to eq("Fais rouler tes épaules vers l'arrière 10 fois")
    expect(json["stages"].last["name"]).to eq("Pomme couronnée")

    get "/api/v1/profile", headers: auth_headers(profile).merge("X-Language" => "hi")
    expect(json["minion"]["stage_name"]).to eq("सेब का बीज")
    expect(json["habit"]["title"]).to eq("पानी पिएँ")
  end

  it "stays in English without a language" do
    get "/api/v1/catalog"
    expect(json["habits"].first["title"]).to eq("Drink water")
  end

  it "translates error messages" do
    get "/api/v1/profile", headers: { "X-Device-Token" => "nope", "X-Language" => "it" }
    expect(json["error"]).to eq("Dispositivo sconosciuto. Configura di nuovo Pip.")
  end
end
