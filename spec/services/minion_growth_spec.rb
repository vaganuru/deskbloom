require "rails_helper"

RSpec.describe MinionGrowth do
  it "starts every day as a seed" do
    minion = described_class.new(0, 7)
    expect(minion.stage.key).to eq("seed")
    expect(minion.next_stage.key).to eq("sprout")
    expect(minion).not_to be_max
    expect(minion.points_to_next).to eq(1)
  end

  it "walks through all six stages over a 7-reminder day (09:00-17:00 every hour)" do
    keys = (0..7).map { |d| described_class.new(d, 7).stage.key }
    expect(keys).to eq(%w[seed sprout sprout sapling blossom blossom baby_apple minion])
  end

  it "uses every stage on a 10-reminder day (every 45 minutes)" do
    keys = (0..10).map { |d| described_class.new(d, 10).stage.key }.uniq
    expect(keys).to eq(%w[seed sprout sapling blossom baby_apple minion])
  end

  it "grows straight to a minion on a short day with one reminder" do
    expect(described_class.new(1, 1).stage.key).to eq("minion")
  end

  it "is fully grown at the daily goal and never goes past it" do
    minion = described_class.new(9, 7)
    expect(minion.done).to eq(7)
    expect(minion).to be_max
    expect(minion.next_stage).to be_nil
    expect(minion.points_to_next).to eq(0)
    expect(minion.progress_percent).to eq(100)
  end

  it "never goes below zero and copes with a zero goal" do
    expect(described_class.new(-3, 7).done).to eq(0)
    expect(described_class.new(0, 0).goal).to eq(1)
  end

  it "counts breaks to the next stage" do
    expect(described_class.new(1, 7).points_to_next).to eq(2) # sprout -> sapling at 3
  end

  it "serialises for the API" do
    expect(described_class.new(3, 7).as_json).to include(done: 3, goal: 7, level: 3, stage: "sapling", progress_percent: 43, max: false)
    expect(described_class.stages_json.size).to eq(6)
  end
end
