class Habit < ApplicationRecord
  belongs_to :profile
  has_many :check_ins, dependent: :destroy

  validates :kind, inclusion: { in: HabitCatalog.kinds }
  validates :duration_minutes, numericality: { only_integer: true, in: 1..60 }

  scope :active, -> { where(active: true) }

  def picked_on?(date)
    selected_on == date
  end

  def details
    HabitCatalog.fetch(kind)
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
      minions_grown: minions_grown,
      remind_at: remind_at&.iso8601
    }
  end
end
