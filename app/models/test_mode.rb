# Test mode lets testers pretend it is another day or time, add sample history and
# reset today, so every scenario (Monday morning, Friday afternoon, a weekend, a full
# month of reports) can be tried in minutes. It is on in development and test, and in
# production only when ENABLE_TEST_MODE=1 is set.
module TestMode
  def self.enabled?
    Rails.env.local? || ENV["ENABLE_TEST_MODE"] == "1"
  end
end
