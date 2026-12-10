# The installable-app manifest (public/manifest.webmanifest) needs its proper type.
Rack::Mime::MIME_TYPES[".webmanifest"] = "application/manifest+json"
