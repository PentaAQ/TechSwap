class ForumThread < ApplicationRecord
  CATEGORIES = %w[Tuning Optimization Troubleshooting Builds General].freeze

  validates :public_id, presence: true, uniqueness: true
  validates :title, presence: true, length: { maximum: 200 }
  validates :body, presence: true
  validates :author_username, presence: true
  validates :category, inclusion: { in: CATEGORIES }

  before_validation :assign_public_id, on: :create
  before_validation :ensure_arrays

  default_scope -> { order(created_at: :desc) }

  def as_json_payload
    {
      id: public_id,
      title: title,
      body: body,
      authorUsername: author_username,
      authorAvatar: author_avatar.to_s,
      category: category,
      tags: tags || [],
      upvotes: upvotes,
      replies: replies,
      createdAt: created_at.to_date.iso8601
    }
  end

  private

  def assign_public_id
    return if public_id.present?

    self.public_id = "t-#{SecureRandom.hex(4)}"
  end

  def ensure_arrays
    self.tags ||= []
  end
end
