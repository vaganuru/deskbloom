# The four starter habits a user can pick from (DISCO-9, DISCO-35, DISCO-36).
module HabitCatalog
  HABITS = {
    "water" => {
      title: "Drink water",
      emoji: "💧",
      description: "Stay hydrated through your work day.",
      instruction: "Fill a glass of water and drink it slowly, sip by sip.",
      durations: [ 1, 2, 3 ],
      default_duration: 1
    },
    "stretch" => {
      title: "Stretch",
      emoji: "🤸",
      description: "Loosen your neck, shoulders and back.",
      instruction: "Stand up, roll your shoulders, reach up high, then gently touch your toes.",
      durations: [ 1, 2, 5 ],
      default_duration: 2
    },
    "walk" => {
      title: "Short walk",
      emoji: "🚶",
      description: "Move your legs and reset your mind.",
      instruction: "Step away from your desk and walk around, inside or outside.",
      durations: [ 5, 10, 15 ],
      default_duration: 5
    },
    "rest_eyes" => {
      title: "Rest your eyes",
      emoji: "👀",
      description: "Give your eyes a break from the screen.",
      instruction: "Look at something about 6 metres away, blink slowly, and relax your eyes.",
      durations: [ 1, 2, 3 ],
      default_duration: 1
    }
  }.freeze

  def self.kinds = HABITS.keys
  def self.fetch(kind) = HABITS.fetch(kind)
  def self.as_json = HABITS.map { |kind, data| data.merge(kind: kind) }
end
