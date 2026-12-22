# Team orchard requests are left out of the logs. A log line has the sender's internet address
# and the time, which could link a weekly number to a person. Errors are still logged.
Rails.application.config.middleware.insert_before Rails::Rack::Logger, Rails::Rack::SilenceRequest,
                                                  path: %r{\A/api/v1/orchard(/|\z)}
