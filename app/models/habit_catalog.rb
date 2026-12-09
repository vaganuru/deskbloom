# The four starter habits a user can pick from (DISCO-9, DISCO-35, DISCO-36).
# A habit can have simple `instruction` text, or numbered `steps` plus a safety `tip`.
module HabitCatalog
  HABITS = {
    "water" => {
      title: "Drink water",
      emoji: "💧",
      description: "A gentle pause for a refreshing sip.",
      instruction: "Fill a glass of water and drink it slowly, sip by sip.",
      steps: [],
      tip: nil,
      durations: [ 1, 2, 3 ],
      default_duration: 1
    },
    "stretch" => {
      title: "Stretch",
      emoji: "🤸",
      description: "Loosen your shoulders and back for a moment.",
      instruction: "Stretch slowly, one step at a time.",
      steps: [
        "Roll your shoulders backwards 10 times",
        "Bend forward slowly and let your arms hang for a few breaths",
        "Rise up on your tiptoes 10 times"
      ],
      tip: "Move gently, never into pain.",
      durations: [ 2, 3, 5 ],
      default_duration: 3
    },
    "walk" => {
      title: "Short walk",
      emoji: "🚶",
      description: "Step away from the desk and move your legs.",
      instruction: "Step away from your desk and walk around, inside or outside.",
      steps: [],
      tip: nil,
      durations: [ 5, 10, 15 ],
      default_duration: 5
    },
    "rest_eyes" => {
      title: "Rest your eyes",
      emoji: "👀",
      description: "Look into the distance and let your eyes soften.",
      instruction: "Look at something about 6 metres away, blink slowly, and relax your eyes.",
      steps: [],
      tip: nil,
      durations: [ 1, 2, 3 ],
      default_duration: 1
    }
  }.freeze

  def self.kinds = HABITS.keys
  def self.fetch(kind) = HABITS.fetch(kind)
  def self.as_json = HABITS.map { |kind, data| data.merge(kind: kind) }
end
