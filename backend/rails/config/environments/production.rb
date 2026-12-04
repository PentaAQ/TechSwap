require "active_support/core_ext/integer/time"

Rails.application.configure do
  config.cache_classes = true
  config.eager_load = true

  config.consider_all_requests_local = false
  config.action_controller.perform_caching = true

  config.log_level = :info
  config.log_tags = [:request_id]

  # Log to STDOUT so container platforms (docker logs) can collect it.
  config.logger = ActiveSupport::TaggedLogging.new(ActiveSupport::Logger.new($stdout))

  # Accept any Host header only when explicitly requested.
  config.hosts.clear if ENV["RAILS_ALLOW_ALL_HOSTS"] == "true"

  config.active_support.deprecation = :notify
  config.active_support.disallowed_deprecation = :log
  config.active_support.disallowed_deprecation_warnings = []

  config.active_record.dump_schema_after_migration = false

  config.i18n.fallbacks = true
end
