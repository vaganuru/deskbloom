require "rails_helper"

RSpec.describe Orchard do
  let(:profile) { create(:profile, work_start: "09:00", work_end: "12:00") } # goal 2
  let(:habit) { create(:habit, profile: profile, kind: "stretch", duration_minutes: 3) }

  it "plants one tree for each day Pip fully grew, newest first" do
    create_list(:check_in, 2, habit: habit, on_date: Date.new(2026, 12, 7))
    create_list(:check_in, 3, habit: habit, on_date: Date.new(2026, 12, 8))
    create(:check_in, habit: habit, on_date: Date.new(2026, 12, 9))                     # only 1 of 2
    create(:check_in, habit: habit, on_date: Date.new(2026, 12, 6), status: "skipped")

    orchard = described_class.new(profile).as_json

    expect(orchard[:total]).to eq(2)
    expect(orchard[:trees]).to eq([
      { date: "2026-12-08", kind: "stretch", emoji: "🤸", breaks: 3 },
      { date: "2026-12-07", kind: "stretch", emoji: "🤸", breaks: 2 }
    ])
  end

  it "shows at most the latest trees but counts them all" do
    stub_const("Orchard::LIMIT", 1)
    create_list(:check_in, 2, habit: habit, on_date: Date.new(2026, 12, 7))
    create_list(:check_in, 2, habit: habit, on_date: Date.new(2026, 12, 8))

    orchard = described_class.new(profile).as_json
    expect(orchard[:total]).to eq(2)
    expect(orchard[:trees].map { |t| t[:date] }).to eq([ "2026-12-08" ])
  end

  it "is empty before the first full day" do
    expect(described_class.new(profile).as_json).to eq(total: 0, trees: [])
  end
end
