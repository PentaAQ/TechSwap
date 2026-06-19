class ApplicationController < ActionController::API
  rescue_from ActiveRecord::RecordNotFound, with: :render_not_found
  rescue_from ActiveRecord::RecordInvalid, with: :render_unprocessable

  attr_reader :current_user

  protected

  def authenticate_user!
    return if current_user

    render_unauthorized
  end

  def current_user
    @current_user ||= load_current_user
  end

  def authorization_token
    header = request.headers["Authorization"].to_s
    return nil unless header.start_with?("Bearer ")

    header.sub("Bearer ", "").strip.presence
  end

  def render_unauthorized(message = "Authentication required.")
    render json: { error: message }, status: :unauthorized
  end

  def render_forbidden(message = "Forbidden.")
    render json: { error: message }, status: :forbidden
  end

  def render_not_found(_exception = nil)
    render json: { error: "Not found." }, status: :not_found
  end

  def render_unprocessable(exception)
    messages = exception.respond_to?(:record) ? exception.record.errors.full_messages : [exception.message]
    render json: { error: "Validation failed", details: messages }, status: :unprocessable_entity
  end

  private

  def load_current_user
    token = authorization_token
    return nil unless token

    payload = JwtService.decode(token)
    return nil unless payload

    User.find_by(public_id: payload["user_id"])
  end
end
