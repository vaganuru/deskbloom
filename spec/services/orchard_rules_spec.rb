require "rails_helper"

RSpec.describe OrchardRules do
  it "rounds to more than one person can add" do
    expect(described_class::ROUND_TO).to be > described_class::MAX_BREAKS
    expect([ 25, 37, 38, 100, 112, 113 ].map { |n| described_class.about(n) }).to eq([ 25, 25, 50, 100, 100, 125 ])
  end

  it "gives no number for very small totals" do
    expect([ 0, 13, 24 ].map { |n| described_class.about(n) }).to eq([ nil, nil, nil ])
  end

  it "picks the tree from the average, so small and big teams are equal" do
    expect(described_class.kind(nil, 5)).to eq("young")
    expect(described_class.kind(25, 5)).to eq("blossom")
    expect(described_class.kind(50, 5)).to eq("fruit")
    expect(described_class.kind(50, 20)).to eq("young")
    expect(described_class.kind(200, 20)).to eq("fruit")
  end
end
