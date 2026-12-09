# The five starter habits a user can pick from (DISCO-9, DISCO-35, DISCO-36).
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
    },
    # For long screen days: a short breathing break calms the mind and eases stress.
    "breathe" => {
      title: "Deep breathing",
      emoji: "🌬️",
      description: "Calm your mind with a few slow, deep breaths.",
      instruction: "Breathe slowly and let your shoulders drop.",
      steps: [
        "Sit back and let your shoulders drop",
        "Breathe in through your nose for 4 counts",
        "Hold for 4 counts, then breathe out slowly for 6 counts",
        "Repeat 5 times"
      ],
      tip: "If you feel dizzy, go back to breathing normally.",
      durations: [ 1, 2, 3 ],
      default_duration: 1
    }
  }.freeze

  def self.kinds = HABITS.keys
  def self.fetch(kind) = HABITS.fetch(kind)
  def self.as_json = HABITS.map { |kind, data| data.merge(kind: kind) }
end
