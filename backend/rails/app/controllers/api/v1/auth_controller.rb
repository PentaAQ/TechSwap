module Api
  module V1
    class AuthController < ApplicationController
      before_action :authenticate_user!, only: %i[me]

      def signup
        user = User.new(signup_params)
        if user.save
          render json: { token: JwtService.encode(user), user: user.as_json_payload }, status: :created
        else
          render json: { error: "Validation failed", details: user.errors.full_messages },
                 status: :unprocessable_entity
        end
      end

      def login
        email = params[:email].to_s.downcase.strip
        user = User.find_by(email: email)
        if user&.authenticate(params[:password].to_s)
          render json: { token: JwtService.encode(user), user: user.as_json_payload }
        else
          render json: { error: "Credenciales inválidas. Intenta de nuevo." }, status: :unauthorized
        end
      end

      def me
        render json: current_user.as_json_payload
      end

      private

      def signup_params
        permitted = params.permit(:username, :email, :password, :role, :bio,
                                  tech_stack: [], trust_badges: [])
        permitted[:role] = "buyer" unless User::ROLES.include?(permitted[:role])
        permitted
      end
    end
  end
end
