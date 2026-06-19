class HardwareRequest < ApplicationRecord
  STATUSES = %w[Open Matched Closed].freeze

  validates :public_id, presence: true, uniqueness: true
  validates :title, presence: true, length: { maximum: 200 }
  validates :description, presence: true
  validates :author_username, presence: true
  validates :budget_max, numericality: { greater_than_or_equal_to: 0 }
  validates :status, inclusion: { in: STATUSES }

  before_validation :assign_public_id, on: :create
  before_validation :ensure_arrays

  default_scope -> { order(created_at: :desc) }

  def as_json_payload
    {
      id: public_id,
      title: title,
      description: description,
      requestedSpecs: requested_specs || [],
      authorUsername: author_username,
      authorAvatar: author_avatar.to_s,
      budgetMax: budget_max.to_f,
      offers: offers,
      status: status,
      createdAt: created_at.to_date.iso8601
    }
  end

  private

  def assign_public_id
    return if public_id.present?

    self.public_id = "hr-#{SecureRandom.hex(4)}"
  end

  def ensure_arrays
    self.requested_specs ||= []
  end
end
