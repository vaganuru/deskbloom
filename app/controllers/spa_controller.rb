# Serves the built React app (public/index.html) for any non-API path.
class SpaController < ActionController::Base
  def index
    index = Rails.public_path.join("index.html")
    if index.exist?
      response.headers["Cache-Control"] = "no-cache"
      render file: index, layout: false
    else
      render plain: "Frontend not built yet. Run: cd client && npm run build", status: :not_found
    end
  end
end
