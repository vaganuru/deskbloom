class Habit < ApplicationRecord
  belongs_to :profile
  has_many :check_ins, dependent: :destroy

  validates :kind, inclusion: { in: HabitCatalog.kinds }
  validates :duration_minutes, numericality: { only_integer: true, in: 1..60 }
  validates :growth_points, numericality: { greater_than_or_equal_to: 0 }

  scope :active, -> { where(active: true) }

  def details
    HabitCatalog.fetch(kind)
  end

  def minion
    MinionGrowth.new(growth_points)
  end

  def as_json(*)
    {
      id: id,
      kind: kind,
      title: details[:title],
      emoji: details[:emoji],
      instruction: details[:instruction],
      steps: details[:steps],
      tip: details[:tip],
      duration_minutes: duration_minutes,
      generation: generation,
      minions_grown: minions_grown,
      remind_at: remind_at&.iso8601
    }
  end
end
