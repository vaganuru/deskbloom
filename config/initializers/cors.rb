# The Vite dev server (port 5173) talks to Rails (port 3000) during development.
Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins ENV.fetch("CORS_ORIGINS", "http://localhost:5173").split(",")
    resource "/api/*", headers: :any, methods: %i[get post patch put delete options]
  end
end
