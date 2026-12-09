# One entry per day for the last 7 days. A past workday with no answer counts as
# "not_today", quietly, without ever being shown as a failure (DISCO-33).
class WeekHistory
  def initialize(profile, habit, today:)
    @profile = profile
    @habit = habit
    @today = today
    @goal = profile.daily_goal
  end

  def days
    range = (@today - 6)..@today
    check_ins = @habit ? CheckIn.where(habit: @profile.habits, on_date: range).group_by(&:on_date) : {}

    range.map do |date|
      entries = check_ins.fetch(date, [])
      done = entries.count { |c| c.status == "done" }
      { date: date.iso8601, weekday: date.strftime("%a"), status: status_for(date, entries, done), done_count: done, goal: @goal }
    end
  end

  def summary
    list = days
    {
      days_done: list.count { |d| d[:status] == "done" },
      total_done: @profile.check_ins.done.count,
      days: list
    }
  end

  private

  def status_for(date, entries, done)
    return "done" if done >= @goal
    return "skipped" if entries.any? { |c| c.status == "skipped" }
    return "partial" if done.positive?
    return "today" if date == @today
    return "rest" unless @profile.workday?(date)
    return "rest" if @habit.nil? || date < @profile.created_at.to_date
    "not_today"
  end
end
