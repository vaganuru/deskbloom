# The four starter habits a user can pick from (DISCO-9, DISCO-35, DISCO-36).
module HabitCatalog
  HABITS = {
    "water" => {
      title: "Drink water",
      emoji: "💧",
      description: "A gentle pause for a refreshing sip.",
      instruction: "Fill a glass of water and drink it slowly, sip by sip.",
      durations: [ 1, 2, 3 ],
      default_duration: 1
    },
    "stretch" => {
      title: "Stretch",
      emoji: "🤸",
      description: "Loosen your shoulders and back for a moment.",
      instruction: "Stand up, roll your shoulders, reach up high, then gently touch your toes.",
      durations: [ 1, 2, 5 ],
      default_duration: 2
    },
    "walk" => {
      title: "Short walk",
      emoji: "🚶",
      description: "Step away from the desk and move your legs.",
      instruction: "Step away from your desk and walk around, inside or outside.",
      durations: [ 5, 10, 15 ],
      default_duration: 5
    },
    "rest_eyes" => {
      title: "Rest your eyes",
      emoji: "👀",
      description: "Look into the distance and let your eyes soften.",
      instruction: "Look at something about 6 metres away, blink slowly, and relax your eyes.",
      durations: [ 1, 2, 3 ],
      default_duration: 1
    }
  }.freeze

  def self.kinds = HABITS.keys
  def self.fetch(kind) = HABITS.fetch(kind)
  def self.as_json = HABITS.map { |kind, data| data.merge(kind: kind) }
end
