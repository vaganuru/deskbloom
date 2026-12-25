FactoryBot.define do
  factory :profile do
    name { "Tester 1" }
    workdays { "1,2,3,4,5" }

    trait :with_habit do
      after(:create) { |profile| create(:habit, profile: profile) }
    end
  end

  factory :habit do
    profile
    kind { "water" }
    duration_minutes { 1 }
  end

  factory :check_in do
    habit
    on_date { Date.current }
    status { "done" }
    duration_minutes { status == "done" ? habit.duration_minutes : 0 }
  end

  factory :company do
    name { "Example company" }
    key_digest { SecretCode.digest(SecretCode.generate) }
  end

  factory :team do
    company
    name { "Support" }
    time_zone { "Europe/Berlin" }
  end
end
