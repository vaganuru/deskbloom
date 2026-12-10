require "rails_helper"

RSpec.describe HabitReport do
  let(:today) { Date.new(2026, 12, 9) } # Wednesday
  let(:profile) { create(:profile, created_at: today - 60, work_start: "09:00", work_end: "11:30") } # reminders 10:00 and 11:00: goal 2
  let(:stretch) { create(:habit, profile: profile, kind: "stretch", duration_minutes: 3, active: false) }
  let(:walk) { create(:habit, profile: profile, kind: "walk", duration_minutes: 10, active: false) }
  let(:water) { create(:habit, profile: profile, kind: "water", duration_minutes: 1, active: false) }
  let(:eyes) { create(:habit, profile: profile, kind: "rest_eyes", duration_minutes: 2) }

  def report(period) = described_class.new(profile, period: period, today: today).as_json

  before do
    create_list(:check_in, 2, habit: stretch, on_date: today)          # full day today
    create(:check_in, habit: walk, on_date: today - 1)
    create(:check_in, habit: water, on_date: today - 2)
    create(:check_in, habit: eyes, on_date: today - 5)
    create(:check_in, habit: eyes, on_date: today - 6, status: "skipped", note: "Back-to-back calls")
    create_list(:check_in, 2, habit: water, on_date: today - 20)       # in the month only
    create(:check_in, habit: water, on_date: today - 9)                # the week before
  end

  it "reports the day" do
    r = report("day")
    expect(r).to include(period: "day", from: "2026-12-09", to: "2026-12-09")
    expect(r[:totals]).to include(breaks: 2, minutes: 6, full_days: 1)
    expect(r[:wellbeing][:physical]).to include(active_minutes: 6, stretches: 2)
    expect(r[:series].size).to eq(1)
  end

  it "reports the week with wellbeing areas and positive highlights" do
    r = report("week")
    expect(r[:totals]).to include(breaks: 5, minutes: 19, full_days: 1)
    expect(r[:wellbeing][:physical]).to include(active_minutes: 16, walks: 1, estimated_steps: 1000)
    expect(r[:wellbeing][:hydration]).to eq(glasses: 1)
    expect(r[:wellbeing][:eyes]).to eq(eye_breaks: 1, minutes: 2)
    expect(r[:wellbeing][:mind]).to include(mindful_pauses: 5, reflections: 1)
    expect(r[:consistency]).to eq(active_days: 4, workdays: 5, percent: 80)
    expect(r[:trend]).to eq(previous_breaks: 1, change_percent: 400)
    expect(r[:series].map { |d| d[:goal] }).to eq([ 2, 2, 0, 0, 2, 2, 2 ])
    expect(r[:reflections]).to eq([ { date: "2026-12-03", note: "Back-to-back calls" } ])
    expect(r[:highlights].join(" ")).to include("5 healthy breaks", "moved your body for 16 minutes", "1000 steps",
                                                "1 mindful glass of water", "1 screen break.", "1 day!", "400% more", "reflect")
    expect(r[:highlights].join(" ")).not_to match(/fail|missed/i)
  end

  it "counts breathing breaks for the mind" do
    breathe = create(:habit, profile: profile, kind: "breathe", duration_minutes: 1, active: false)
    create_list(:check_in, 2, habit: breathe, on_date: today - 1)
    r = report("week")
    expect(r[:wellbeing][:mind][:breathing_breaks]).to eq(2)
    expect(r[:highlights].join(" ")).to include("2 calming breathing breaks")
  end

  it "reports the month" do
    r = report("month")
    expect(r[:totals][:breaks]).to eq(8)
    expect(r[:series].size).to eq(30)
  end

  it "falls back to the week for an unknown period" do
    expect(report("year")[:period]).to eq("week")
  end

  it "stays encouraging when nothing happened yet" do
    fresh = create(:profile, created_at: today)
    r = described_class.new(fresh, period: "week", today: today).as_json
    expect(r[:totals][:breaks]).to eq(0)
    expect(r[:trend][:change_percent]).to be_nil
    expect(r[:consistency]).to include(workdays: 1, percent: 0)
    expect(r[:highlights]).to eq([ "Every day is a fresh seed. Your next break is a great place to start. 🌱" ])
  end

  it "handles no workdays yet" do
    weekend = create(:profile, created_at: today, workdays: "0")
    expect(described_class.new(weekend, period: "day", today: today).as_json[:consistency][:percent]).to eq(0)
  end

  it "uses singular words for one break" do
    solo = create(:profile, created_at: today - 3)
    create(:check_in, habit: create(:habit, profile: solo), on_date: today)
    expect(described_class.new(solo, period: "day", today: today).as_json[:highlights].first).to include("1 healthy break ")
  end
end

RSpec.describe HabitReport, "before sign-up" do
  it "shows no reminders for days before the user joined" do
    profile = create(:profile, created_at: Date.new(2026, 12, 8))
    series = described_class.new(profile, period: "week", today: Date.new(2026, 12, 9)).as_json[:series]
    expect(series.map { |d| d[:goal] }).to eq([ 0, 0, 0, 0, 0, 7, 7 ])
  end
end
