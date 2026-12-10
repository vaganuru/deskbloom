# Records an "I did it" or "Not today" answer. Each "I did it" grows today's minion;
# reaching the daily goal counts one more fully grown minion.
class CheckInRecorder
  Result = Data.define(:check_in, :minion, :leveled_up, :reached_max) do
    def success? = check_in.persisted?
  end

  def initialize(habit, today:, goal:, at: Time.current)
    @habit = habit
    @at = at
    @today = today
    @goal = goal
  end

  def call(status:, note: nil)
    before = minion
    check_in = nil

    Habit.transaction do
      duration = status == "done" ? @habit.duration_minutes : 0
      check_in = @habit.check_ins.create(status: status, note: note, on_date: @today, duration_minutes: duration, created_at: @at)
      if check_in.persisted? && status == "done"
        @habit.update!(remind_at: nil)
        # The main habit keeps the count, whichever habit of the mix finished the day.
        (@habit.profile.active_habit || @habit).increment!(:minions_grown) if minion.max? && !before.max?
      end
    end

    after = minion
    Result.new(
      check_in: check_in,
      minion: after,
      leveled_up: after.stage.level > before.stage.level,
      reached_max: after.max? && !before.max?
    )
  end

  private

  def minion
    # Counts every habit, so switching habit during the day keeps today's growth.
    MinionGrowth.new(@habit.profile.check_ins.done.where(on_date: @today).count, @goal)
  end
end
