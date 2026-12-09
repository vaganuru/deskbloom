# The green apple minion grows one step every time the user completes their habit.
# Pure Ruby, so the growth rules are easy to read and test (DISCO-40).
class MinionGrowth
  Stage = Data.define(:level, :key, :name, :min_points, :message)

  STAGES = [
    Stage.new(1, "seed",       "Apple Seed",         0, "A tiny seed, ready to grow with you."),
    Stage.new(2, "sprout",     "Sprout",             1, "Look, a little sprout!"),
    Stage.new(3, "sapling",    "Sapling",            3, "Growing taller every day."),
    Stage.new(4, "blossom",    "Blossom",            5, "Your minion is blooming!"),
    Stage.new(5, "baby_apple", "Baby Green Apple",   7, "A little green apple appears."),
    Stage.new(6, "minion",     "Green Apple Minion", 10, "Fully grown! Time to celebrate!")
  ].freeze

  MAX_POINTS = STAGES.last.min_points

  attr_reader :points

  def initialize(points)
    @points = points.to_i.clamp(0, MAX_POINTS)
  end

  def stage
    STAGES.reverse.find { |s| points >= s.min_points }
  end

  def next_stage
    STAGES.find { |s| s.min_points > points }
  end

  def max?
    points >= MAX_POINTS
  end

  # Progress towards the next stage, 0..100.
  def progress_percent
    return 100 if max?
    span = next_stage.min_points - stage.min_points
    (((points - stage.min_points).to_f / span) * 100).round
  end

  def grow
    self.class.new(points + 1)
  end

  def as_json(*)
    {
      points: points,
      max_points: MAX_POINTS,
      level: stage.level,
      stage: stage.key,
      stage_name: stage.name,
      message: stage.message,
      next_stage_name: next_stage&.name,
      points_to_next: next_stage ? next_stage.min_points - points : 0,
      progress_percent: progress_percent,
      max: max?
    }
  end

  def self.stages_json
    STAGES.map { |s| { level: s.level, key: s.key, name: s.name, min_points: s.min_points } }
  end
end
