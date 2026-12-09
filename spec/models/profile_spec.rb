require "rails_helper"

RSpec.describe Profile do
  subject(:profile) { build(:profile) }

  it { is_expected.to have_many(:habits).dependent(:destroy) }
  it { is_expected.to validate_presence_of(:companion_name) }
  it { is_expected.to validate_length_of(:name).is_at_most(50) }
  it { is_expected.to validate_inclusion_of(:reminder_interval_minutes).in_array([ 45, 60, 90 ]).with_message("must be 45, 60 or 90 minutes") }
  it { is_expected.to validate_numericality_of(:meeting_buffer_minutes).only_integer.is_in(0..60) }

  it "generates a device token on create" do
    expect(create(:profile).device_token).to be_present
  end

  it "uses friendly defaults (Mon-Fri, 09:00-17:00, every hour, sounds on)" do
    expect(profile).to have_attributes(companion_name: "Pip", work_start: "09:00", work_end: "17:00",
                                       workday_numbers: [ 1, 2, 3, 4, 5 ], reminder_interval_minutes: 60,
                                       sounds_enabled: true, remind_after_meetings: false)
  end

  describe "reminder slots and the daily goal" do
    it "reminds every hour from 10:00 to 16:00 on a 9-to-5 day" do
      expect(profile.reminder_slots).to eq(%w[10:00 11:00 12:00 13:00 14:00 15:00 16:00])
      expect(profile.daily_goal).to eq(7)
    end

    it "supports every 45 and every 90 minutes" do
      profile.reminder_interval_minutes = 45
      expect(profile.reminder_slots.first(3)).to eq(%w[09:45 10:30 11:15])
      expect(profile.daily_goal).to eq(10)
      profile.reminder_interval_minutes = 90
      expect(profile.reminder_slots).to eq(%w[10:30 12:00 13:30 15:00 16:30])
    end

    it "has no slots for broken times" do
      profile.work_start = "nine"
      expect(profile.reminder_slots).to eq([])
    end

    it "needs working hours longer than the interval" do
      profile.assign_attributes(work_start: "09:00", work_end: "09:30")
      expect(profile).not_to be_valid
      expect(profile.errors[:base].first).to match(/longer than the reminder interval/)
    end
  end

  it "rejects badly formatted times" do
    profile.work_start = "9am"
    expect(profile).not_to be_valid
    expect(profile.errors[:work_start]).to include("must look like 09:00")
  end

  it "rejects an end time before the start time" do
    profile.assign_attributes(work_start: "17:00", work_end: "09:00")
    expect(profile).not_to be_valid
    expect(profile.errors[:work_end]).to be_present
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

  it "knows if the user already checked in on a date" do
    habit = create(:habit)
    create(:check_in, habit: habit, on_date: Date.new(2026, 12, 9))
    expect(habit.profile.checked_in_on?(Date.new(2026, 12, 9))).to be true
    expect(habit.profile.checked_in_on?(Date.new(2026, 12, 10))).to be false
  end

  it "returns the active habit" do
    profile = create(:profile)
    create(:habit, profile: profile, active: false)
    active = create(:habit, profile: profile, kind: "walk", duration_minutes: 5)
    expect(profile.active_habit).to eq(active)
  end

  it "includes reminder settings in its JSON" do
    expect(profile.as_json).to include(reminder_interval_minutes: 60, daily_goal: 7, sounds_enabled: true,
                                       reminder_slots: include("10:00"))
  end
end
