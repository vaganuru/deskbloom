require "rails_helper"

RSpec.describe WeekHistory do
  let(:today) { Date.new(2026, 12, 9) } # Wednesday
  let(:profile) { create(:profile, created_at: today - 30, work_start: "09:00", work_end: "12:00") } # goal 2
  let(:habit) { create(:habit, profile: profile) }

  it "labels each of the last seven days" do
    create_list(:check_in, 2, habit: habit, on_date: today - 1, status: "done")
    create(:check_in, habit: habit, on_date: today - 2, status: "skipped")
    create(:check_in, habit: habit, on_date: today - 6, status: "done")

    days = described_class.new(profile, habit, today: today).days.index_by { |d| d[:date] }

    expect(days.size).to eq(7)
    expect(days[(today - 1).iso8601]).to include(status: "done", done_count: 2, goal: 2)
    expect(days[(today - 2).iso8601][:status]).to eq("skipped")
    expect(days[(today - 3).iso8601][:status]).to eq("rest")       # Sunday
    expect(days[(today - 5).iso8601][:status]).to eq("not_today")  # Friday, no answer
    expect(days[(today - 6).iso8601][:status]).to eq("partial")    # Thursday, 1 of 2
    expect(days[today.iso8601][:status]).to eq("today")
  end

  it "does not count days before the user signed up" do
    new_profile = create(:profile, created_at: today)
    new_habit = create(:habit, profile: new_profile)
    statuses = described_class.new(new_profile, new_habit, today: today).days.map { |d| d[:status] }
    expect(statuses).not_to include("not_today")
  end

  it "summarises the week" do
    create_list(:check_in, 2, habit: habit, on_date: today, status: "done")
    summary = described_class.new(profile, habit, today: today).summary
    expect(summary).to include(days_done: 1, total_done: 2)
  end

  it "copes with no habit" do
    expect(described_class.new(profile, nil, today: today).days.map { |d| d[:status] }).to all(satisfy { |s| %w[rest today].include?(s) })
  end
end
