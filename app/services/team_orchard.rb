# What a member sees of their team's orchard. It has no member count and no individual
# numbers, and does not say when the orchard rested for a week.
class TeamOrchard
  def initialize(team, now)
    @team = team
    @now = now
  end

  def as_json(*)
    trees = @team.trees.order(week_start: :desc).to_a
    {
      team: @team.name,
      invite_code: @team.invite_code,
      opened: @team.opened,
      people_needed: OrchardRules::MIN_SHARERS,
      max_breaks: OrchardRules::MAX_BREAKS,
      open_weeks: open_weeks,
      total: trees.size,
      trees: trees.map { |tree| { week_start: tree.week_start.iso8601, kind: tree.kind, about_breaks: tree.about_breaks } },
      milestones: OrchardRules::MILESTONES.map { |key, at| { key: key, trees: at, reached: trees.size >= at } }
    }
  end

  private

  def open_weeks
    week = @team.week
    week.open_weeks(@now).map { |start| { week_start: start.iso8601, closes_at: week.closes_at(start).iso8601 } }
  end
end
