require "rails_helper"

RSpec.describe OrchardWeek do
  subject(:week) { described_class.new("Europe/Berlin") }

  let(:monday) { Date.new(2026, 12, 14) }

  it "closes on the next Monday at 10:00 in the team's time zone" do
    expect(week.closes_at(monday)).to eq(Time.utc(2026, 12, 21, 9))
    expect(week).not_to be_closed(monday, Time.utc(2026, 12, 21, 8, 59))
    expect(week).to be_closed(monday, Time.utc(2026, 12, 21, 9))
  end

  it "keeps 10:00 local time when the clocks change" do
    expect(week.closes_at(Date.new(2027, 3, 22))).to eq(Time.utc(2027, 3, 29, 8))
  end

  it "still accepts last week's number early on Monday" do
    expect(week.open_weeks(Time.utc(2026, 12, 21, 8))).to eq([ monday, monday + 7 ])
    expect(week.open_weeks(Time.utc(2026, 12, 21, 9))).to eq([ monday + 7 ])
    expect(week.last_closed(Time.utc(2026, 12, 21, 8))).to eq(monday - 7)
    expect(week.last_closed(Time.utc(2026, 12, 21, 9))).to eq(monday)
  end

  it "uses the team's day, not the server's" do
    expect(described_class.new("Asia/Kolkata").start(Time.utc(2026, 12, 20, 20))).to eq(monday + 7)
  end
end
