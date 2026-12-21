Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins Rails.application.config.x.frontend_origins

    resource "*",
      headers: :any,
      expose: %w[ Total-Count ],
      methods: %i[get post patch put delete options head]
  end
end
