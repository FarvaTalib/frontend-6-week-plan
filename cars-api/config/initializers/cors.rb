Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins ENV.fetch("FRONTEND_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")

    resource "/cars*",
      headers: :any,
      methods: %i[get post patch put delete options head]
  end
end
