# Issues and verifies JWTs that both this service and the Django service trust.
# The shared secret comes from the JWT_SHARED_SECRET environment variable.
class JwtService
  ALGORITHM = "HS256".freeze

  class << self
    def encode(user)
      payload = {
        user_id: user.public_id,
        username: user.username,
        email: user.email,
        role: user.role,
        iat: Time.current.to_i,
        exp: (Time.current + ttl_hours.hours).to_i
      }
      JWT.encode(payload, secret, ALGORITHM)
    end

    def decode(token)
      decoded, = JWT.decode(token, secret, true, algorithm: ALGORITHM)
      decoded
    rescue JWT::DecodeError, JWT::ExpiredSignature
      nil
    end

    private

    def secret
      ENV.fetch("JWT_SHARED_SECRET", "techswap-shared-jwt-secret-change-me")
    end

    def ttl_hours
      ENV.fetch("JWT_TTL_HOURS", "24").to_i
    end
  end
end
