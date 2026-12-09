require "rails_helper"

RSpec.describe "Reports API" do
  let(:profile) { create(:profile, :with_habit) }

  before { travel_to(Time.utc(2026, 12, 9, 12)) }
  after { travel_back }

  it "returns a report for each period" do
    create(:check_in, habit: profile.active_habit, on_date: Date.new(2026, 12, 9))
    %w[day week month].each do |period|
      get "/api/v1/report", params: { period: period }, headers: auth_headers(profile)
      expect(response).to have_http_status(:ok)
      expect(json["period"]).to eq(period)
      expect(json["totals"]["breaks"]).to eq(1)
      expect(json.keys).to include("wellbeing", "consistency", "trend", "series", "highlights")
    end
  end

  it "needs a device token" do
    get "/api/v1/report"
    expect(response).to have_http_status(:unauthorized)
  end
end
