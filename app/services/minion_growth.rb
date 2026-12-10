# Every workday Pip starts as a seed. Each "I did it" grows Pip a little; completing
# every reminder of the day grows Pip into a fully grown, crowned green apple (DISCO-40).
class MinionGrowth
  Stage = Data.define(:level, :key, :name, :message)

  STAGES = [
    Stage.new(1, "seed",       "Apple Seed",         "A new day, a new seed. Let's grow!"),
    Stage.new(2, "sprout",     "Sprout",             "Look, a little sprout!"),
    Stage.new(3, "sapling",    "Sapling",            "Growing taller with every break."),
    Stage.new(4, "blossom",    "Blossom",            "Blooming beautifully!"),
    Stage.new(5, "baby_apple", "Baby Green Apple",   "A little green apple appears."),
    Stage.new(6, "minion",     "Crowned Apple",      "Fully grown! What a day!")
  ].freeze

  LAST = STAGES.size - 1

  attr_reader :done, :goal

  def initialize(done, goal)
    @goal = [ goal.to_i, 1 ].max
    @done = done.to_i.clamp(0, @goal)
  end

  # 0 -> seed, all done -> minion, the steps in between spread over stages 2-5.
  def self.stage_index(done, goal)
    return 0 if done <= 0
    return LAST if done >= goal

    1 + ((done - 1) * (LAST - 1) / (goal - 1))
  end

  def stage
    STAGES[self.class.stage_index(done, goal)]
  end

  def max?
    done >= goal
  end

  def next_stage
    STAGES[self.class.stage_index(done, goal) + 1] unless max?
  end

  # Breaks still needed to reach the next stage.
  def points_to_next
    return 0 if max?
    current = self.class.stage_index(done, goal)
    ((done + 1)..goal).find { |d| self.class.stage_index(d, goal) > current } - done
  end

  def progress_percent
    ((done.to_f / goal) * 100).round
  end

  def as_json(*)
    {
      done: done,
      goal: goal,
      level: stage.level,
      stage: stage.key,
      stage_name: Lingo.t(stage.name),
      message: Lingo.t(stage.message),
      next_stage_name: next_stage && Lingo.t(next_stage.name),
      points_to_next: points_to_next,
      progress_percent: progress_percent,
      max: max?
    }
  end

  def self.stages_json
    STAGES.map { |s| { level: s.level, key: s.key, name: Lingo.t(s.name) } }
  end
end
