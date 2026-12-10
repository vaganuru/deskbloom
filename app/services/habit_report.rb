# Daily, weekly and monthly reports with positive feedback: what the user did for
# their body (movement, water, eyes) and their mind (pauses, reflection, consistency).
# It only ever celebrates what happened; missed days are never called failures.
class HabitReport
  PERIODS = { "day" => 1, "week" => 7, "month" => 30 }.freeze
  STEPS_PER_WALK_MINUTE = 100 # a gentle walking pace, used for an estimate only

  def initialize(profile, period:, today:)
    @profile = profile
    @period = PERIODS.key?(period) ? period : "week"
    @today = today
    @days = PERIODS.fetch(@period)
    @range = (@today - (@days - 1))..@today
    @previous = (@range.first - @days)..(@range.first - 1)
  end

  def as_json(*)
    done = done_in(@range)
    {
      period: @period,
      from: @range.first.iso8601,
      to: @range.last.iso8601,
      totals: totals(done),
      wellbeing: wellbeing(done),
      consistency: consistency(done),
      trend: trend(done.size),
      series: series(done),
      reflections: reflections,
      highlights: highlights(done)
    }
  end

  private

  def check_ins_in(range)
    @profile.check_ins.includes(:habit).where(on_date: range)
  end

  def done_in(range)
    check_ins_in(range).select { |c| c.status == "done" }
  end

  def minutes_for(done, *kinds)
    done.select { |c| kinds.include?(c.habit.kind) }.sum(&:duration_minutes)
  end

  def count_for(done, kind)
    done.count { |c| c.habit.kind == kind }
  end

  def totals(done)
    {
      breaks: done.size,
      minutes: done.sum(&:duration_minutes),
      full_days: full_days(done)
    }
  end

  def wellbeing(done)
    walk = minutes_for(done, "walk")
    {
      physical: {
        active_minutes: minutes_for(done, "stretch", "walk"),
        stretches: count_for(done, "stretch"),
        walks: count_for(done, "walk"),
        estimated_steps: walk * STEPS_PER_WALK_MINUTE
      },
      hydration: { glasses: count_for(done, "water") },
      eyes: { eye_breaks: count_for(done, "rest_eyes"), minutes: minutes_for(done, "rest_eyes") },
      mind: { mindful_pauses: done.size, breathing_breaks: count_for(done, "breathe"),
              screen_free_minutes: done.sum(&:duration_minutes), reflections: reflections.size }
    }
  end

  def full_days(done)
    goal = @profile.daily_goal
    done.group_by(&:on_date).count { |_date, list| list.size >= goal }
  end

  def workdays_so_far
    start = [ @range.first, @profile.created_at.to_date ].max
    (start..@today).count { |d| @profile.workday?(d) }
  end

  def consistency(done)
    active_days = done.map(&:on_date).uniq.size
    workdays = workdays_so_far
    {
      active_days: active_days,
      workdays: workdays,
      percent: workdays.zero? ? 0 : ((active_days.to_f / workdays) * 100).round.clamp(0, 100)
    }
  end

  def trend(current)
    previous = done_in(@previous).size
    change = previous.zero? ? nil : (((current - previous).to_f / previous) * 100).round
    { previous_breaks: previous, change_percent: change }
  end

  def series(done)
    by_date = done.group_by(&:on_date)
    @range.map do |date|
      { date: date.iso8601, weekday: date.strftime("%a"), done: by_date.fetch(date, []).size,
        goal: @profile.workday?(date) && date >= @profile.created_at.to_date ? @profile.daily_goal : 0 }
    end
  end

  def reflections
    @reflections ||= check_ins_in(@range).where.not(note: [ nil, "" ]).order(created_at: :desc).limit(5)
                                         .map { |c| { date: c.on_date.iso8601, note: c.note } }
  end

  # Friendly sentences, only about what went well.
  def highlights(done)
    list = []
    well = wellbeing(done)
    list << "You took #{done.size} healthy #{done.size == 1 ? 'break' : 'breaks'} away from your screen." if done.any?
    list << "You moved your body for #{well[:physical][:active_minutes]} minutes." if well[:physical][:active_minutes].positive?
    if well[:physical][:estimated_steps].positive?
      list << "Your walks added roughly #{well[:physical][:estimated_steps]} steps."
    end
    list << "You drank #{well[:hydration][:glasses]} mindful glasses of water." if well[:hydration][:glasses].positive?
    list << "You gave your eyes #{well[:eyes][:eye_breaks]} screen breaks." if well[:eyes][:eye_breaks].positive?
    breaths = well[:mind][:breathing_breaks]
    list << "You took #{breaths} calming breathing #{breaths == 1 ? 'break' : 'breaks'} for your mind." if breaths.positive?
    full = full_days(done)
    list << "Pip grew into a fully grown, crowned apple on #{full} #{full == 1 ? 'day' : 'days'}! 🍏" if full.positive?
    change = trend(done.size)[:change_percent]
    list << "That's #{change}% more breaks than the #{@period == 'day' ? 'day' : @period} before. Great momentum!" if change&.positive?
    list << "You took time to reflect on your day. Self-awareness is growth too." if reflections.any?
    list << "Every day is a fresh seed. Your next break is a great place to start. 🌱" if list.empty?
    list
  end
end
