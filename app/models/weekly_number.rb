# How many breaks one member took in a week. It lives only until the week's total is worked
# out (see CloseOrchardWeeks).
class WeeklyNumber < ApplicationRecord
  belongs_to :team_member

  validates :breaks, numericality: { only_integer: true, in: 0..OrchardRules::MAX_BREAKS }
end
