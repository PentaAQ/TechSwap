# Zeitwerk maps api/v1/*_controller.rb → Api::V1::*Controller.
# Avoid API/JWT acronyms here; they break constant names (API::V1, JWTService).
ActiveSupport::Inflector.inflections(:en) do |inflect|
end
