# A team with one shared orchard. It opens when enough people have joined, and stays open:
# closing it again would tell the others that someone left.
class Team < ApplicationRecord
  belongs_to :company
  has_many :members, class_name: "TeamMember", dependent: :destroy
  has_many :weekly_numbers, through: :members
  has_many :trees, class_name: "TeamTree", dependent: :destroy

  validates :name, presence: true, length: { maximum: 50 }
  validate :time_zone_exists
  before_create { self.invite_code = SecretCode.generate }

  # Adds a member and returns their random code. The code cannot be read again later.
  def join!
    code = SecretCode.generate
    with_lock do
      members.create!(code_digest: SecretCode.digest(code))
      update!(opened: true) if !opened && members.count >= OrchardRules::MIN_SHARERS
    end
    code
  end

  def week
    OrchardWeek.new(time_zone)
  end

  private

  def time_zone_exists
    errors.add(:time_zone, "is not known") unless ActiveSupport::TimeZone[time_zone.to_s]
  end
end
