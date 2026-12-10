require "rails_helper"

RSpec.describe Profile, "daily mix and quiet hours" do
  let(:profile) { create(:profile, :with_habit) } # main habit: water
  let(:today) { Date.new(2026, 12, 9) }

  describe "the daily mix" do
    it "takes turns: main habit first, then each habit of the mix" do
      profile.update!(mix_kinds: "stretch,rest_eyes")
      expect(profile.rotation.map(&:kind)).to eq(%w[water stretch rest_eyes])

      kinds = 4.times.map do
        habit = profile.current_habit(today)
        create(:check_in, habit: habit, on_date: today)
        habit.kind
      end
      expect(kinds).to eq(%w[water stretch rest_eyes water])
    end

    it "gives a mix habit its own row with the default duration, and reuses old rows" do
      old = create(:habit, profile: profile, kind: "walk", duration_minutes: 10, active: false)
      profile.update!(mix_kinds: "walk,breathe")
      expect(profile.rotation.second).to eq(old)
      expect(profile.rotation.third).to have_attributes(kind: "breathe", duration_minutes: 1, active: false)
      expect(profile.active_habit.kind).to eq("water")
    end

    it "leaves out the main habit and repeats" do
      profile.update!(mix_kinds: "water,stretch,stretch")
      expect(profile.mix_list).to eq(%w[stretch])
    end

    it "only uses habits from the list, at most four" do
      profile.mix_kinds = "juggling"
      expect(profile).not_to be_valid
      profile.mix_kinds = "stretch,walk,rest_eyes,breathe,seated_stretch"
      expect(profile).not_to be_valid
      expect(profile.errors[:mix_kinds].join).to match(/at most 4/)
    end

    it "has no rotation without a habit" do
      bare = create(:profile)
      expect(bare.rotation).to eq([])
      expect(bare.current_habit(today)).to be_nil
    end
  end

  describe "quiet hours" do
    it "drops reminders in quiet hours, so the day has fewer breaks" do
      profile.update!(quiet_start: "12:00", quiet_end: "13:30")
      expect(profile.reminder_slots).to eq(%w[10:00 11:00 14:00 15:00 16:00])
      expect(profile.daily_goal).to eq(5)
    end

    it "needs a start and an end, in order, as times" do
      expect(build(:profile, quiet_start: "12:00")).not_to be_valid
      expect(build(:profile, quiet_start: "noon", quiet_end: "13:00")).not_to be_valid
      expect(build(:profile, quiet_start: "13:00", quiet_end: "12:00")).not_to be_valid
      expect(build(:profile, quiet_start: "12:00", quiet_end: "13:00")).to be_valid
    end

    it "keeps at least one reminder in the day" do
      expect(build(:profile, quiet_start: "09:00", quiet_end: "17:00")).not_to be_valid
    end
  end
end
