require "rails_helper"

RSpec.describe Profile do
  subject(:profile) { build(:profile) }

  it { is_expected.to have_many(:habits).dependent(:destroy) }
  it { is_expected.to validate_presence_of(:companion_name) }
  it { is_expected.to validate_length_of(:name).is_at_most(50) }

  it "generates a device token on create" do
    expect(create(:profile).device_token).to be_present
  end

  it "uses friendly defaults (Mon-Fri, 09:00-17:00, Pip)" do
    expect(profile).to have_attributes(companion_name: "Pip", work_start: "09:00", work_end: "17:00",
                                       workday_numbers: [ 1, 2, 3, 4, 5 ])
  end

  it "rejects badly formatted times" do
    profile.reminder_time = "9am"
    expect(profile).not_to be_valid
    expect(profile.errors[:reminder_time]).to include("must look like 09:00")
  end

  it "rejects an end time before the start time" do
    profile.assign_attributes(work_start: "17:00", work_end: "09:00")
    expect(profile).not_to be_valid
    expect(profile.errors[:work_end]).to be_present
  end

  it "keeps the daily reminder inside working hours" do
    profile.reminder_time = "18:30"
    expect(profile).not_to be_valid
    expect(profile.errors[:reminder_time]).to include("should be during your working hours")
    profile.reminder_time = "09:00"
    expect(profile).to be_valid
  end

  it "knows if the user already checked in on a date" do
    habit = create(:habit)
    create(:check_in, habit: habit, on_date: Date.new(2026, 12, 9))
    expect(habit.profile.checked_in_on?(Date.new(2026, 12, 9))).to be true
    expect(habit.profile.checked_in_on?(Date.new(2026, 12, 10))).to be false
  end

  it "needs at least one valid workday" do
    profile.workdays = ""
    expect(profile).not_to be_valid
    profile.workdays = "1,9"
    expect(profile).not_to be_valid
  end

  it "knows which dates are workdays" do
    expect(profile.workday?(Date.new(2026, 12, 7))).to be true  # Monday
    expect(profile.workday?(Date.new(2026, 12, 6))).to be false # Sunday
  end

  it "returns the active habit" do
    profile = create(:profile)
    create(:habit, profile: profile, active: false)
    active = create(:habit, profile: profile, kind: "walk", duration_minutes: 5)
    expect(profile.active_habit).to eq(active)
  end
end
