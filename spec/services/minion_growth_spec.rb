require "rails_helper"

RSpec.describe MinionGrowth do
  it "starts as a seed" do
    minion = described_class.new(0)
    expect(minion.stage.key).to eq("seed")
    expect(minion.next_stage.key).to eq("sprout")
    expect(minion).not_to be_max
  end

  it "walks through every stage in order" do
    keys = (0..described_class::MAX_POINTS).map { |p| described_class.new(p).stage.key }.uniq
    expect(keys).to eq(%w[seed sprout sapling blossom baby_apple minion])
  end

  it "is fully grown at the max and never goes past it" do
    minion = described_class.new(described_class::MAX_POINTS + 5)
    expect(minion.points).to eq(described_class::MAX_POINTS)
    expect(minion).to be_max
    expect(minion.next_stage).to be_nil
    expect(minion.progress_percent).to eq(100)
    expect(minion.grow.points).to eq(described_class::MAX_POINTS)
  end

  it "never goes below zero" do
    expect(described_class.new(-3).points).to eq(0)
  end

  it "computes progress towards the next stage" do
    expect(described_class.new(3).progress_percent).to eq(0)   # sapling 3 -> blossom 5
    expect(described_class.new(4).progress_percent).to eq(50)
  end

  it "grows by one point" do
    expect(described_class.new(2).grow.points).to eq(3)
  end

  it "serialises for the API" do
    expect(described_class.new(1).as_json).to include(level: 2, stage: "sprout", points_to_next: 2, max: false)
    expect(described_class.stages_json.size).to eq(6)
  end
end
