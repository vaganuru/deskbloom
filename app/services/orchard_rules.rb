# The numbers that keep a team orchard private and fair.
module OrchardRules
  # With fewer people sharing, a total could give one person away.
  MIN_SHARERS = 5
  # The most breaks one person can add in a week.
  MAX_BREAKS = 20
  # Totals are rounded to this. It is more than one person can add.
  ROUND_TO = 25
  KINDS = %w[young blossom fruit].freeze
  MILESTONES = { "bench" => 4, "beehive" => 8, "pond" => 12 }.freeze

  # The rounded total, or nil when it is so small that it would show that nearly everyone
  # took no breaks.
  def self.about(total)
    (total.to_f / ROUND_TO).round * ROUND_TO if total >= ROUND_TO
  end

  # The kind of tree depends on the average, so small teams do as well as big ones. It uses
  # the rounded total: the exact one would let the tree narrow the total down further.
  def self.kind(about, sharers)
    average = about.to_f / sharers
    return "fruit" if average >= 10

    average >= 5 ? "blossom" : "young"
  end
end
