require "rails_helper"

RSpec.describe CloseOrchardWeeks do
  let(:team) { create(:team) }
  let(:monday) { Date.new(2026, 12, 14) }
  let(:before_closing) { Time.utc(2026, 12, 21, 8, 59) }
  let(:closing) { Time.utc(2026, 12, 21, 9) }

  def share(*breaks, week: monday)
    breaks.each do |n|
      member = TeamMember.find_by_code(team.join!)
      member.weekly_numbers.create!(week_start: week, breaks: n)
    end
  end

  it "grows no tree for 4 sharers, and still deletes their numbers" do
    share(10, 10, 10, 10)
    described_class.new(team, closing).call
    expect(team.trees).to be_empty
    expect(WeeklyNumber.count).to eq(0)
  end

  it "grows one tree for 5 sharers, then deletes every number" do
    share(20, 12, 9, 8, 4)
    described_class.new(team, closing).call
    expect(team.trees.sole).to have_attributes(week_start: monday, about_breaks: 50, kind: "fruit")
    expect(WeeklyNumber.count).to eq(0)
  end

  it "counts people who took no breaks as sharers, without showing a zero" do
    share(0, 0, 0, 0, 0)
    described_class.new(team, closing).call
    expect(team.trees.sole).to have_attributes(about_breaks: nil, kind: "young")
  end

  it "waits until Monday at 10:00, and leaves the new week alone" do
    share(5, 5, 5, 5, 5)
    TeamMember.first.weekly_numbers.create!(week_start: monday + 7, breaks: 1)
    described_class.new(team, before_closing).call
    expect(WeeklyNumber.count).to eq(6)
    described_class.new(team, closing).call
    expect(WeeklyNumber.pluck(:week_start)).to eq([ monday + 7 ])
  end

  it "changes nothing when it runs again, even if late numbers slipped in" do
    share(5, 5, 5, 5, 5)
    described_class.new(team, closing).call
    share(20, 20, 20, 20, 20)
    expect { described_class.new(team, closing).call }.not_to(change { team.trees.sole.attributes })
    expect(WeeklyNumber.count).to eq(0)
  end

  it "closes the weeks of every team" do
    share(5, 5, 5, 5, 5)
    described_class.for_all(closing)
    expect(TeamTree.count).to eq(1)
  end

  it "overwrites deleted rows in the database file" do
    expect(ActiveRecord::Base.connection.select_value("PRAGMA secure_delete")).to eq(1)
  end
end
