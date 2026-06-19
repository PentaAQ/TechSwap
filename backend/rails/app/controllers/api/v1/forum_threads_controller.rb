module Api
  module V1
    class ForumThreadsController < ApplicationController
      before_action :authenticate_user!, only: %i[create upvote]

      def index
        threads = ForumThread.all
        threads = threads.where(category: params[:category]) if params[:category].present?
        render json: threads.map(&:as_json_payload)
      end

      def create
        thread = ForumThread.new(thread_params.merge(
                                   author_username: current_user.username,
                                   author_avatar: current_user.avatar_url
                                 ))
        if thread.save
          render json: thread.as_json_payload, status: :created
        else
          render json: { error: "Validation failed", details: thread.errors.full_messages },
                 status: :unprocessable_entity
        end
      end

      def upvote
        thread = ForumThread.find_by!(public_id: params[:id])
        thread.update!(upvotes: thread.upvotes + 1)
        render json: thread.as_json_payload
      end

      private

      def thread_params
        permitted = params.permit(:title, :body, :category, tags: [])
        permitted[:tags] ||= params[:tags] if params.key?(:tags)
        permitted
      end
    end
  end
end
