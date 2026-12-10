class ApplicationController < ActionController::API
  around_action :use_client_time_zone
  around_action :use_client_language

  rescue_from ActiveRecord::RecordNotFound do
    render json: { error: Lingo.t("Not found") }, status: :not_found
  end

  rescue_from ActionController::ParameterMissing do |e|
    render json: { error: e.message }, status: :bad_request
  end

  private

  # The browser sends its IANA time zone (e.g. "Europe/Berlin") so "today" matches the user's day.
  def use_client_time_zone(&block)
    zone = ActiveSupport::TimeZone[request.headers["X-Time-Zone"].to_s] || Time.zone
    Time.use_zone(zone, &block)
  end

  # The browser sends the language picked in Settings (English by default).
  def use_client_language(&block)
    Lingo.with(request.headers["X-Language"].to_s, &block)
  end

  # The current time, or the simulated time a tester picked in test mode (X-Test-Time header).
  def now
    @now ||= simulated_time || Time.current
  end

  def today
    now.to_date
  end

  def simulated_time
    raw = request.headers["X-Test-Time"].presence
    return unless raw && TestMode.enabled?

    Time.zone.parse(raw)
  rescue ArgumentError
    nil
  end

  def render_errors(record)
    render json: { errors: record.errors.full_messages }, status: :unprocessable_content
  end
end
