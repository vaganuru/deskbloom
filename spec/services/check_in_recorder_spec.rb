require "rails_helper"

RSpec.describe CheckInRecorder do
  let(:habit) { create(:habit) }
  let(:today) { Date.new(2026, 12, 9) }
  subject(:recorder) { described_class.new(habit, today: today, goal: 3) }

  it "grows today's minion with each 'I did it'" do
    result = recorder.call(status: "done")
    expect(result).to be_success
    expect(result.minion.done).to eq(1)
    expect(result.leveled_up).to be true # seed -> sprout
    expect(result.check_in.on_date).to eq(today)
  end

  it "stamps the check-in with the given time, so test mode can pretend" do
    at = Time.utc(2026, 12, 9, 10, 30)
    result = described_class.new(habit, today: today, goal: 3, at: at).call(status: "done")
    expect(result.check_in.created_at).to eq(at)
  end

  it "does not grow the minion on a skipped day" do
    result = recorder.call(status: "skipped", note: "Too many meetings")
    expect(result).to be_success
    expect(result.minion.done).to eq(0)
    expect(result.leveled_up).to be false
  end

  it "clears a pending reminder once the habit is done" do
    habit.update!(remind_at: 1.day.from_now)
    recorder.call(status: "done")
    expect(habit.reload.remind_at).to be_nil
  end

  it "celebrates once when the daily goal is reached and counts a grown minion" do
    2.times { recorder.call(status: "done") }
    final = recorder.call(status: "done")
    expect(final.reached_max).to be true
    expect(habit.reload.minions_grown).to eq(1)

    extra = recorder.call(status: "done")
    expect(extra.reached_max).to be false
    expect(habit.reload.minions_grown).to eq(1)
  end

  it "starts fresh the next day" do
    3.times { recorder.call(status: "done") }
    tomorrow = described_class.new(habit, today: today + 1, goal: 3).call(status: "done")
    expect(tomorrow.minion.done).to eq(1)
    expect(tomorrow.minion.stage.key).to eq("sprout")
  end

  it "returns an unsaved check-in for an invalid status" do
    result = recorder.call(status: "nope")
    expect(result).not_to be_success
  end
end
