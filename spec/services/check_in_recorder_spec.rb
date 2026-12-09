require "rails_helper"

RSpec.describe CheckInRecorder do
  let(:habit) { create(:habit) }
  let(:today) { Date.new(2026, 12, 9) }
  subject(:recorder) { described_class.new(habit, today: today) }

  it "grows the minion when the habit is done" do
    result = recorder.call(status: "done")
    expect(result).to be_success
    expect(habit.reload.growth_points).to eq(1)
    expect(result.leveled_up).to be true # seed -> sprout
    expect(result.check_in.on_date).to eq(today)
  end

  it "does not grow the minion on a skipped day" do
    result = recorder.call(status: "skipped", note: "Too many meetings")
    expect(result).to be_success
    expect(habit.reload.growth_points).to eq(0)
    expect(result.leveled_up).to be false
  end

  it "clears a pending reminder once the habit is done" do
    habit.update!(remind_at: 1.day.from_now)
    recorder.call(status: "done")
    expect(habit.reload.remind_at).to be_nil
  end

  it "reports reaching the max exactly once" do
    habit.update!(growth_points: MinionGrowth::MAX_POINTS - 1)
    first = recorder.call(status: "done")
    expect(first.reached_max).to be true
    second = recorder.call(status: "done")
    expect(second.reached_max).to be false
    expect(habit.reload.growth_points).to eq(MinionGrowth::MAX_POINTS)
  end

  it "returns an unsaved check-in for an invalid status" do
    result = recorder.call(status: "nope")
    expect(result).not_to be_success
    expect(habit.reload.growth_points).to eq(0)
  end
end
