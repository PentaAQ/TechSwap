module Api
  module V1
    class UsersController < ApplicationController
      before_action :authenticate_user!, only: %i[update]
      before_action :load_user

      def show
        render json: @user.as_json_payload
      end

      def update
        return render_forbidden("You can only update your own profile.") unless @user.id == current_user.id

        if @user.update(profile_params)
          render json: @user.as_json_payload
        else
          render json: { error: "Validation failed", details: @user.errors.full_messages },
                 status: :unprocessable_entity
        end
      end

      def update_reputation
        unless internal_request?
          return render_forbidden("Solo el servicio interno puede actualizar la reputación.")
        end

        unless REPUTATION_EVENTS.include?(reputation_event)
          return render json: { error: "Evento de reputación no válido." }, status: :unprocessable_entity
        end

        # Idempotencia: si Django reenvía un evento con el mismo eventId
        # (reintento u outbox), no se vuelve a aplicar.
        event_id = params[:eventId].to_s.presence
        if event_id && ReputationEvent.exists?(event_id: event_id)
          return render json: @user.as_json_payload.merge(duplicate: true)
        end

        ActiveRecord::Base.transaction do
          ReputationEvent.create!(event_id: event_id, user: @user, event: reputation_event) if event_id
          apply_reputation_event!
        end

        render json: @user.reload.as_json_payload
      rescue ActiveRecord::RecordNotUnique
        # Dos entregas simultáneas del mismo evento: la otra ya lo aplicó.
        render json: @user.reload.as_json_payload.merge(duplicate: true)
      end

      private

      def internal_request?
        secret = ENV.fetch("INTERNAL_API_SECRET", "techswap-internal-secret-change-me")
        request.headers["X-TechSwap-Internal"].to_s == secret
      end

      REPUTATION_EVENTS = %w[review sale_completed refund].freeze

      def reputation_event
        params[:event].to_s
      end

      def apply_reputation_event!
        case reputation_event
        when "review"
          @user.apply_review!(
            performance: params[:performanceScore],
            accuracy: params[:accuracyScore],
            rating: params[:rating]
          )
        when "sale_completed"
          @user.record_sale_completed!
        when "refund"
          @user.record_refund!
        end
      end

      def load_user
        @user = User.find_by!(username: params[:username])
      end

      def profile_params
        permitted = params.permit(:bio, :avatar_url, :github_connected, :linkedin_connected,
                                  tech_stack: [], trust_badges: [])

        # Translate camelCase keys from the frontend if present.
        permitted[:avatar_url] ||= params[:avatarUrl] if params.key?(:avatarUrl)
        permitted[:tech_stack] ||= params[:techStack] if params.key?(:techStack)
        permitted[:trust_badges] ||= params[:trustBadges] if params.key?(:trustBadges)
        permitted[:github_connected] = params[:githubConnected] if params.key?(:githubConnected)
        permitted[:linkedin_connected] = params[:linkedinConnected] if params.key?(:linkedinConnected)
        permitted
      end
    end
  end
end
