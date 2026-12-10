# Every English text the server sends to the app, used to check that each language is complete.
module LingoKeys
  STRING = /"((?:[^"\\]|\\.)*)"/

  def self.all
    keys = []
    HabitCatalog::HABITS.each_value do |habit|
      keys.concat(habit.slice(*HabitCatalog::TEXT).values.compact)
      keys.concat(habit[:steps])
    end
    MinionGrowth::STAGES.each { |stage| keys.push(stage.name, stage.message) }
    keys.concat(HabitReport::TREND.values)
    Dir[Rails.root.join("app/**/*.rb")].each do |file|
      next if file.end_with?("lingo.rb") # its comments show examples only

      File.read(file).scan(/Lingo\.(?:t|plural)\(([^)]*)/).each do |(args)|
        keys.concat(args.scan(STRING).flatten.map { |s| s.gsub('\\"', '"') })
      end
    end
    keys.uniq.reject { |key| key.start_with?("%") }.sort # "%H:%M" is a time format, not text
  end
end
