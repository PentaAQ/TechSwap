Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    if ENV.fetch("CORS_ALLOW_ALL", Rails.env.development? ? "true" : "false") == "true"
      origins "*"
    else
      origins(*ENV.fetch("CORS_ORIGINS", "http://localhost:5173").split(",").map(&:strip))
    end

    resource "*",
      headers: :any,
      expose: %w[Authorization],
      methods: %i[get post patch put delete options head]
  end
end
