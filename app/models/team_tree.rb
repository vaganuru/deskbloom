# The tree a team grew in one week, with the rounded total. The exact total is never stored.
class TeamTree < ApplicationRecord
  belongs_to :team

  validates :kind, inclusion: { in: OrchardRules::KINDS }
end
