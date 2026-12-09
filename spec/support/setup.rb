RSpec.configure do |config|
  config.include FactoryBot::Syntax::Methods
  config.include ActiveSupport::Testing::TimeHelpers
end

Shoulda::Matchers.configure do |config|
  config.integrate do |with|
    with.test_framework :rspec
    with.library :rails
  end
end

module ApiHelpers
  def json = JSON.parse(response.body)

  def auth_headers(profile, zone: "UTC")
    { "X-Device-Token" => profile.device_token, "X-Time-Zone" => zone }
  end
end

RSpec.configure { |config| config.include ApiHelpers, type: :request }
