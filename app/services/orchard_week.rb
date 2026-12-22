# A team's week runs from Monday to Sunday in the team's time zone. Its numbers are accepted
# until the next Monday at 10:00, when the new tree appears.
class OrchardWeek
  CLOSING_HOUR = 10

  def initialize(time_zone)
    @zone = ActiveSupport::TimeZone[time_zone]
  end

  def start(now)
    now.in_time_zone(@zone).to_date.beginning_of_week(:monday)
  end

  def closes_at(week_start)
    next_monday = week_start + 7
    @zone.local(next_monday.year, next_monday.month, next_monday.day, CLOSING_HOUR)
  end

  def closed?(week_start, now)
    now >= closes_at(week_start)
  end

  # The weeks that numbers can be sent for: this one, and early on Monday also the last one.
  def open_weeks(now)
    this_week = start(now)
    [ this_week - 7, this_week ].reject { |week| closed?(week, now) }
  end

  def last_closed(now)
    open_weeks(now).first - 7
  end
end
