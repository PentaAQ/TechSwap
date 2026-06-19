module Api
  module V1
    class HardwareRequestsController < ApplicationController
      before_action :authenticate_user!, only: %i[create update destroy]

      def index
        requests = HardwareRequest.all
        requests = requests.where(status: params[:status]) if params[:status].present?
        render json: requests.map(&:as_json_payload)
      end

      def create
        request = HardwareRequest.new(request_params.merge(
                                        author_username: current_user.username,
                                        author_avatar: current_user.avatar_url
                                      ))
        if request.save
          render json: request.as_json_payload, status: :created
        else
          render json: { error: "Validation failed", details: request.errors.full_messages },
                 status: :unprocessable_entity
        end
      end

      def update
        request = HardwareRequest.find_by!(public_id: params[:id])
        if request.author_username != current_user.username
          return render_forbidden("You can only update your own requests.")
        end

        if request.update(update_params)
          render json: request.as_json_payload
        else
          render json: { error: "Validation failed", details: request.errors.full_messages },
                 status: :unprocessable_entity
        end
      end

      def destroy
        request = HardwareRequest.find_by!(public_id: params[:id])
        if request.author_username != current_user.username
          return render_forbidden("You can only close your own requests.")
        end

        request.update!(status: "Closed")
        head :no_content
      end

      private

      def request_params
        permitted = params.permit(:title, :description, :budget_max,
                                  requested_specs: %i[label value])
        permitted[:budget_max] ||= params[:budgetMax] if params.key?(:budgetMax)
        permitted[:requested_specs] ||= params[:requestedSpecs] if params.key?(:requestedSpecs)
        permitted
      end

      def update_params
        permitted = params.permit(:status, :offers, :title, :description, :budget_max,
                                  requested_specs: %i[label value])
        permitted[:budget_max] ||= params[:budgetMax] if params.key?(:budgetMax)
        permitted
      end
    end
  end
end
