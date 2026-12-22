# What a company sees: its teams, whether each orchard is open, and rounded sums for the
# whole company. Never a person, a member count or one team's total.
class CompanyOrchards
  # With one team, the company total would be that team's total.
  MIN_TEAMS = 2

  def initialize(company, now)
    @company = company
    @now = now
  end

  def as_json(*)
    teams = @company.teams.order(:name)
    {
      company: @company.name,
      about_breaks_last_week: last_week_total(teams),
      trees: TeamTree.where(team: teams).count,
      teams: teams.map { |team| { id: team.id, name: team.name, opened: team.opened, invite_code: team.invite_code } }
    }
  end

  private

  def last_week_total(teams)
    trees = teams.filter_map { |team| team.trees.find_by(week_start: team.week.last_closed(@now)) }
    trees.sum { |tree| tree.about_breaks.to_i }.nonzero? if trees.size >= MIN_TEAMS
  end
end
