# DeskBloom speaks English (the default), German, French, Italian, Spanish, Hindi and Telugu.
# The English text is the key, the same as in the browser app:
#   Lingo.t("Hi {name}!", name: "Asha")
# Each request runs in the language from the X-Language header (see ApplicationController).
# A missing translation falls back to English.
module Lingo
  LANGUAGES = %w[en de fr it es hi te].freeze
  DIR = Rails.root.join("config/lingo")

  def self.dictionary(lang)
    return {} if lang == "en"

    @dictionaries ||= {}
    @dictionaries[lang] ||= YAML.load_file(DIR.join("#{lang}.yml")).freeze
  end

  def self.current
    ActiveSupport::IsolatedExecutionState[:lingo] || "en"
  end

  def self.with(lang)
    previous = ActiveSupport::IsolatedExecutionState[:lingo]
    ActiveSupport::IsolatedExecutionState[:lingo] = LANGUAGES.include?(lang) ? lang : "en"
    yield
  ensure
    ActiveSupport::IsolatedExecutionState[:lingo] = previous
  end

  def self.t(text, **vars)
    template = dictionary(current)[text] || text
    template.gsub(/\{(\w+)\}/) { vars.key?(Regexp.last_match(1).to_sym) ? vars[Regexp.last_match(1).to_sym].to_s : Regexp.last_match(0) }
  end

  # Lingo.plural(3, "{n} break", "{n} breaks") -> "3 breaks"
  def self.plural(count, one, many, **vars)
    t(count == 1 ? one : many, n: count, **vars)
  end
end
