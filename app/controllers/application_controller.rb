class ApplicationController < ActionController::API
  around_action :use_client_time_zone

  rescue_from ActiveRecord::RecordNotFound do
    render json: { error: "Not found" }, status: :not_found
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

  def today
    Time.zone.today
  end

  def render_errors(record)
    render json: { errors: record.errors.full_messages }, status: :unprocessable_content
  end
end
