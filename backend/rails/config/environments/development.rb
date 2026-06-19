require "active_support/core_ext/integer/time"

Rails.application.configure do
  config.cache_classes = false
  config.eager_load = false

  config.consider_all_requests_local = true

  if Rails.root.join("tmp/caching-dev.txt").exist?
    config.action_controller.perform_caching = true
    config.action_controller.enable_fragment_cache_logging = true
    config.cache_store = :memory_store
    config.public_file_server.headers = { "Cache-Control" => "public, max-age=#{2.days.to_i}" }
  else
    config.action_controller.perform_caching = false
    config.cache_store = :null_store
  end

  config.active_support.deprecation = :log
  config.active_support.disallowed_deprecation = :raise
  config.active_support.disallowed_deprecation_warnings = []

  config.active_record.migration_error = :page_load
  config.active_record.verbose_query_logs = true
  config.active_record.dump_schema_after_migration = false

  config.action_dispatch.show_exceptions = :all
  config.consider_all_requests_local = true

  # Tunnel tools (Cloudflare, OpenTunnel, ngrok) send a random Host header.
  # Django already allows all hosts in DEBUG; mirror that here for dev.
  if ENV.fetch("RAILS_ALLOW_ALL_HOSTS", "true").downcase == "true"
    config.hosts.clear
  end
end
