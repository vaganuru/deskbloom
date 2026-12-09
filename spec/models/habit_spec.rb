require "rails_helper"

RSpec.describe Habit do
  subject(:habit) { build(:habit) }

  it { is_expected.to belong_to(:profile) }
  it { is_expected.to have_many(:check_ins).dependent(:destroy) }
  it { is_expected.to validate_inclusion_of(:kind).in_array(HabitCatalog.kinds) }
  it { is_expected.to validate_numericality_of(:duration_minutes).only_integer.is_in(1..60) }

  it "exposes catalog details and the minion" do
    expect(habit.details[:title]).to eq("Drink water")
    expect(habit.minion).to be_a(MinionGrowth)
  end

  it "serialises with instruction and duration" do
    expect(habit.as_json).to include(kind: "water", title: "Drink water", duration_minutes: 1, remind_at: nil)
  end
end

RSpec.describe CheckIn do
  it { is_expected.to belong_to(:habit) }
  it { is_expected.to validate_inclusion_of(:status).in_array(%w[done skipped]) }
  it { is_expected.to validate_presence_of(:on_date) }
  it { is_expected.to validate_length_of(:note).is_at_most(500) }

  it "serialises" do
    check_in = create(:check_in, note: "busy")
    expect(check_in.as_json).to include(status: "done", note: "busy", on_date: Date.current.iso8601)
  end
end

RSpec.describe HabitCatalog do
  it "offers four habits with instructions and durations" do
    expect(described_class.kinds).to eq(%w[water stretch walk rest_eyes])
    described_class.as_json.each do |habit|
      expect(habit).to include(:kind, :title, :instruction, :durations, :default_duration)
      expect(habit[:durations]).to include(habit[:default_duration])
    end
  end
end
