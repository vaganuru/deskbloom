require "rails_helper"
require Rails.root.join("lib/lingo_keys")

RSpec.describe Lingo do
  after { described_class.instance_variable_set(:@dictionaries, nil) }

  it "speaks English by default and fills in placeholders" do
    expect(described_class.current).to eq("en")
    expect(described_class.t("Not found")).to eq("Not found")
    expect(described_class.plural(2, "{n} break", "{n} breaks")).to eq("2 breaks")
    expect(described_class.t("Hi {name}!")).to eq("Hi {name}!")
  end

  it "switches language for a block, then goes back" do
    described_class.with("de") do
      expect(described_class.t("Drink water")).to eq("Wasser trinken")
      expect(described_class.plural(1, "You moved your body for {n} minute.", "You moved your body for {n} minutes."))
        .to eq("Du hast dich 1 Minute lang bewegt.")
    end
    expect(described_class.current).to eq("en")
  end

  it "falls back to English for an unknown language or text" do
    described_class.with("xx") { expect(described_class.current).to eq("en") }
    described_class.with("it") { expect(described_class.t("Something new")).to eq("Something new") }
  end

  describe "the word lists" do
    keys = LingoKeys.all
    placeholders = ->(text) { text.scan(/\{\w+\}/).sort }

    (Lingo::LANGUAGES - [ "en" ]).each do |lang|
      it "translates every server text into #{lang}, with the same placeholders" do
        dict = described_class.dictionary(lang)
        expect(keys.size).to be > 60
        expect(keys - dict.keys).to eq([])
        expect(dict.keys - keys).to eq([])
        expect(dict.reject { |k, v| placeholders.(k) == placeholders.(v) }.keys).to eq([])
      end
    end
  end
end
