# Pip's orchard: one tree for every day Pip grew fully (all of that day's breaks done).
# It only ever shows what went well; days without a full Pip are simply not in it.
class Orchard
  LIMIT = 60

  def initialize(profile)
    @profile = profile
    @goal = profile.daily_goal
  end

  def as_json(*)
    full = full_days
    { total: full.size, trees: full.first(LIMIT) }
  end

  private

  def full_days
    done = @profile.check_ins.done.includes(:habit).order(:created_at).group_by(&:on_date)
    done.select { |_date, list| list.size >= @goal }
        .sort_by { |date, _list| date }.reverse
        .map do |date, list|
          details = list.last.habit.details
          { date: date.iso8601, kind: list.last.habit.kind, emoji: details[:emoji], breaks: list.size }
        end
  end
end
