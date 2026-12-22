require "rails_helper"
require "rake"

RSpec.describe "Company orchards API" do
  let(:created) { Company.create_with_key!("Example company") }
  let(:company) { created.first }
  let(:headers) { { "X-Company-Key" => created.last } }
  let(:last_week) { Date.new(2026, 12, 14) }

  before { travel_to(Time.utc(2026, 12, 22, 12)) }
  after { travel_back }

  def grow(name, about)
    team = create(:team, company: company, name: name, opened: true)
    team.trees.create!(week_start: last_week, kind: "fruit", about_breaks: about)
  end

  it "adds a team and returns its invite code" do
    post "/api/v1/orchard/company/teams", params: { name: "Support", time_zone: "Europe/Berlin" }, headers: headers
    expect(response).to have_http_status(:created)
    expect(json["teams"]).to eq([ { "id" => Team.sole.id, "name" => "Support", "opened" => false,
                                    "invite_code" => Team.sole.invite_code } ])
    post "/api/v1/orchard/company/teams", params: { name: "", time_zone: "Mars" }, headers: headers
    expect(response).to have_http_status(:unprocessable_content)
  end

  it "shows one rounded total for the company, and none for a team" do
    grow("Support", 125)
    grow("Product", 100)
    get "/api/v1/orchard/company", headers: headers
    expect(json).to include("about_breaks_last_week" => 225, "trees" => 2)
    expect(json["teams"].flat_map(&:keys).uniq).to contain_exactly("id", "name", "opened", "invite_code")
  end

  it "hides the company total when it comes from one team" do
    grow("Support", 125)
    get "/api/v1/orchard/company", headers: headers
    expect(json["about_breaks_last_week"]).to be_nil
  end

  it "needs the company's own key, and shows only its own teams" do
    create(:team, name: "Another company's team")
    get "/api/v1/orchard/company", headers: headers
    expect(json["teams"]).to eq([])
    get "/api/v1/orchard/company", headers: { "X-Company-Key" => "wrong" }
    expect(response).to have_http_status(:unauthorized)
    get "/api/v1/orchard/company"
    expect(response).to have_http_status(:unauthorized)
  end

  describe "the server tasks" do
    before { Rails.application.load_tasks unless Rake::Task.task_defined?("orchard:close_weeks") }

    it "adds a company whose printed key works" do
      output = StringIO.new
      $stdout = output
      Rake::Task["orchard:add_company"].execute(Rake::TaskArguments.new([ :name ], [ "Printed Ltd" ]))
      expect(Company.find_by_key(output.string[/\h{32}/]).name).to eq("Printed Ltd")
    ensure
      $stdout = STDOUT
    end

    it "closes finished weeks" do
      team = create(:team)
      5.times { TeamMember.find_by_code(team.join!).weekly_numbers.create!(week_start: last_week, breaks: 5) }
      Rake::Task["orchard:close_weeks"].execute
      expect(team.trees.count).to eq(1)
      expect(WeeklyNumber.count).to eq(0)
    end
  end
end
