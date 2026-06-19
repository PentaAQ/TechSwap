require_relative "boot"

require "rails"
# Pick only the components needed for an API-only service.
require "active_model/railtie"
require "active_job/railtie"
require "active_record/railtie"
require "action_controller/railtie"
require "action_view/railtie"
require "rails/test_unit/railtie"

Bundler.require(*Rails.groups)

module TechswapCommunity
  class Application < Rails::Application
    config.load_defaults 7.1

    # API-only mode: skip session/cookie middleware so we behave like a JSON service.
    config.api_only = true

    # Add app/services to autoload paths.
    config.autoload_paths += %W[#{config.root}/app/services]
    config.eager_load_paths += %W[#{config.root}/app/services]

    config.time_zone = "UTC"
    config.active_record.default_timezone = :utc
  end
end
