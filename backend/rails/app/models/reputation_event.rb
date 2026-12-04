# Registro de un evento de reputación ya aplicado (deduplicación por event_id).
class ReputationEvent < ApplicationRecord
  belongs_to :user

  validates :event_id, presence: true
  validates :event, presence: true
end
