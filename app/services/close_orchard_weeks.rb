# Turns each finished week into one tree with a rounded total, then deletes the numbers it
# came from. A week with too few sharers leaves no tree, and its numbers are deleted too.
# Safe to run as often as you like.
class CloseOrchardWeeks
  def self.for_all(now = Time.current)
    Team.find_each { |team| new(team, now).call }
  end

  def initialize(team, now)
    @team = team
    @now = now
  end

  def call
    @team.transaction do
      numbers = @team.weekly_numbers
      numbers.distinct.pluck(:week_start).select { |week| @team.week.closed?(week, @now) }.each do |week|
        of_week = numbers.where(week_start: week)
        grow_tree(week, of_week.pluck(:breaks))
        WeeklyNumber.where(id: of_week.pluck(:id)).delete_all
      end
    end
  end

  private

  def grow_tree(week, breaks)
    return if breaks.size < OrchardRules::MIN_SHARERS || @team.trees.exists?(week_start: week)

    about = OrchardRules.about(breaks.sum)
    @team.trees.create!(week_start: week, about_breaks: about, kind: OrchardRules.kind(about, breaks.size))
  end
end
