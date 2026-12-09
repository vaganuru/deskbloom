class CheckIn < ApplicationRecord
  STATUSES = %w[done skipped].freeze

  belongs_to :habit

  validates :status, inclusion: { in: STATUSES }
  validates :on_date, presence: true
  validates :note, length: { maximum: 500 }

  scope :done, -> { where(status: "done") }
  scope :skipped, -> { where(status: "skipped") }

  def as_json(*)
    { id: id, status: status, on_date: on_date.iso8601, note: note, duration_minutes: duration_minutes, created_at: created_at.iso8601 }
  end
end
