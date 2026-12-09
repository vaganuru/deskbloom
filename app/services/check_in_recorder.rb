# Records an "I did it" or "Not today" answer and grows the minion.
class CheckInRecorder
  Result = Data.define(:check_in, :minion, :leveled_up, :reached_max) do
    def success? = check_in.persisted?
  end

  def initialize(habit, today:)
    @habit = habit
    @today = today
  end

  def call(status:, note: nil)
    before = @habit.minion
    check_in = nil

    Habit.transaction do
      check_in = @habit.check_ins.create(status: status, note: note, on_date: @today)
      if check_in.persisted? && status == "done" && !before.max?
        @habit.update!(growth_points: before.grow.points, remind_at: nil)
      end
    end

    after = @habit.reload.minion
    Result.new(
      check_in: check_in,
      minion: after,
      leveled_up: after.stage.level > before.stage.level,
      reached_max: after.max? && !before.max?
    )
  end
end
