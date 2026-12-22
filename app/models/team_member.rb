# One device in a team, known only by a random code. No name, no email and no joining date.
class TeamMember < ApplicationRecord
  belongs_to :team
  has_many :weekly_numbers, dependent: :destroy

  def self.find_by_code(code)
    find_by(code_digest: SecretCode.digest(code)) if code.present?
  end
end
