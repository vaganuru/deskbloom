require "rails_helper"

RSpec.describe "Team orchards API" do
  let(:team) { create(:team) }

  before { travel_to(Time.utc(2026, 12, 18, 15)) } # a Friday
  after { travel_back }

  def join
    post "/api/v1/orchard/join", params: { invite_code: team.invite_code }
    json["member_code"]
  end

  def send_number(code, breaks, week: "2026-12-14")
    put "/api/v1/orchard/weekly_number", params: { week_start: week, breaks: breaks }, headers: { "X-Orchard-Code" => code }
  end

  def orchard(code)
    get "/api/v1/orchard", headers: { "X-Orchard-Code" => code }
    json
  end

  it "shows only the team's name before joining" do
    get "/api/v1/orchard/invite", params: { invite_code: team.invite_code }
    expect(json).to eq("team" => "Support")
    get "/api/v1/orchard/invite", params: { invite_code: "wrong" }
    expect(response).to have_http_status(:not_found)
    post "/api/v1/orchard/join"
    expect(response).to have_http_status(:bad_request)
  end

  it "keeps no name, email, date or readable code for a member" do
    code = join
    expect(response).to have_http_status(:created)
    expect(TeamMember.sole.attributes.keys).to contain_exactly("id", "team_id", "code_digest")
    expect(TeamMember.sole.code_digest).not_to include(code)
  end

  it "accepts no numbers until 5 people have joined" do
    codes = Array.new(4) { join }
    expect(orchard(codes.first)["opened"]).to be(false)
    send_number(codes.first, 6)
    expect(response).to have_http_status(:conflict)
    expect(WeeklyNumber.count).to eq(0)

    join
    expect(orchard(codes.first)["opened"]).to be(true)
    send_number(codes.first, 6)
    expect(response).to have_http_status(:no_content)
  end

  it "grows the tree on Monday at 10:00 and never shows people or numbers" do
    codes = Array.new(6) { join }
    codes.zip([ 20, 12, 9, 8, 4, 7 ]) { |code, breaks| send_number(code, breaks) }
    before = orchard(codes.first)
    expect(before).to include("total" => 0, "trees" => [])

    travel_to(Time.utc(2026, 12, 21, 9))
    after = orchard(codes.first)
    expect(after["trees"]).to eq([ { "week_start" => "2026-12-14", "kind" => "blossom", "about_breaks" => 50 } ])
    expect(after.keys).to contain_exactly("team", "invite_code", "opened", "people_needed", "max_breaks", "open_weeks",
                                          "total", "trees", "milestones")
    expect(WeeklyNumber.count).to eq(0)
  end

  describe "sending a number" do
    let!(:codes) { Array.new(5) { join } }

    it "replaces the number when it is sent again" do
      send_number(codes.first, 6)
      send_number(codes.first, 7)
      expect(WeeklyNumber.pluck(:breaks)).to eq([ 7 ])
    end

    it "refuses numbers outside 0 to 20" do
      [ -1, 21, "many", 2.5, nil ].each do |breaks|
        send_number(codes.first, breaks)
        expect(response).to have_http_status(:unprocessable_content)
      end
      expect(WeeklyNumber.count).to eq(0)
    end

    it "refuses closed weeks, future weeks and days that are not a Monday" do
      %w[2026-12-07 2026-12-21 2026-12-15 soon].each do |week|
        send_number(codes.first, 5, week: week)
        expect(response).to have_http_status(:conflict)
      end
    end
  end

  it "deletes the waiting number when someone leaves, and the orchard stays open" do
    codes = Array.new(5) { join }
    send_number(codes.first, 6)
    delete "/api/v1/orchard/membership", headers: { "X-Orchard-Code" => codes.first }
    expect(response).to have_http_status(:no_content)
    expect(WeeklyNumber.count).to eq(0)
    expect(orchard(codes.last)["opened"]).to be(true)
    orchard(codes.first)
    expect(response).to have_http_status(:unauthorized)
  end

  it "marks the rewards the orchard has reached" do
    code = join
    4.times { |n| team.trees.create!(week_start: Date.new(2026, 11, 2) + (7 * n), kind: "fruit", about_breaks: 50) }
    expect(orchard(code)["milestones"].map { |m| m.values_at("key", "reached") })
      .to eq([ [ "bench", true ], [ "beehive", false ], [ "pond", false ] ])
  end

  it "leaves orchard requests out of the logs" do
    log = StringIO.new
    logger = ActiveSupport::Logger.new(log)
    Rails.logger.broadcast_to(logger)
    get "/api/v1/catalog"
    expect(log.string).to include("/api/v1/catalog")
    log.truncate(0)
    orchard(join)
    expect(log.string).not_to include("orchard")
  ensure
    Rails.logger.stop_broadcasting_to(logger)
  end

  it "can run without the habit API" do
    stub_const("ENV", ENV.to_h.merge("ORCHARD_ONLY" => "1"))
    post "/api/v1/profile"
    expect(response).to have_http_status(:not_found)
    join
    expect(response).to have_http_status(:created)
  end
end
