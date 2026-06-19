class User < ApplicationRecord
  ROLES = %w[buyer seller].freeze

  has_secure_password

  validates :public_id, presence: true, uniqueness: true
  validates :username, presence: true, uniqueness: { case_sensitive: false },
                      length: { minimum: 3, maximum: 32 }
  validates :email, presence: true, uniqueness: { case_sensitive: false },
                    format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :role, inclusion: { in: ROLES }
  validates :password, length: { minimum: 6 }, if: -> { password.present? }

  before_validation :assign_public_id, on: :create
  before_validation :downcase_email
  before_validation :assign_defaults, on: :create

  scope :sellers, -> { where(role: "seller") }
  scope :buyers, -> { where(role: "buyer") }

  def apply_review!(performance:, accuracy:, rating:)
    rep = (reputation || default_reputation).dup
    review_avg = (performance.to_f + accuracy.to_f + rating.to_f) / 3.0
    scaled = (review_avg / 5.0) * 100.0
    old_score = rep["technicalTrustScore"].to_f
    reviews_count = rep.fetch("_reviewCount", 0).to_i + 1
    new_score = ((old_score * (reviews_count - 1)) + scaled) / reviews_count
    rep["technicalTrustScore"] = [[new_score.round, 100].min, 0].max
    rep["_reviewCount"] = reviews_count
    refresh_fulfillment!(rep)
    refresh_badges!(rep)
    update!(reputation: rep, trust_badges: trust_badges)
  end

  def record_sale_completed!
    rep = (reputation || default_reputation).dup
    rep["_completedSales"] = rep.fetch("_completedSales", rep["totalSales"]).to_i + 1
    rep["totalSales"] = rep["_completedSales"]
    refresh_fulfillment!(rep)
    refresh_badges!(rep)
    update!(reputation: rep, trust_badges: trust_badges)
  end

  def record_refund!
    rep = (reputation || default_reputation).dup
    rep["_cancelledSales"] = rep.fetch("_cancelledSales", 0).to_i + 1
    refresh_fulfillment!(rep)
    refresh_badges!(rep)
    update!(reputation: rep, trust_badges: trust_badges)
  end

  # Returns the camelCase JSON shape the frontend expects.
  def as_json_payload
    {
      id: public_id,
      username: username,
      email: email,
      role: role,
      avatarUrl: avatar_url,
      bio: bio.to_s,
      techStack: tech_stack || [],
      githubConnected: github_connected,
      linkedinConnected: linkedin_connected,
      trustBadges: trust_badges || [],
      reputation: reputation || default_reputation,
      memberSince: member_since.iso8601
    }
  end

  private

  def assign_public_id
    return if public_id.present?

    self.public_id = "u-#{SecureRandom.hex(6)}"
  end

  def downcase_email
    self.email = email.to_s.downcase.strip
  end

  def assign_defaults
    self.tech_stack    ||= []
    self.trust_badges  ||= role == "seller" ? ["Verified"] : []
    self.reputation    ||= default_reputation
    self.member_since  ||= Date.current
    self.avatar_url    = default_avatar if avatar_url.blank?
  end

  def default_reputation
    {
      "fulfillmentRatePct" => 100,
      "cancellationRatePct" => 0,
      "technicalTrustScore" => role == "seller" ? 85 : 80,
      "totalSales" => 0,
      "totalPurchases" => 0
    }
  end

  def default_avatar
    color = role == "seller" ? "10b981" : "8b5cf6"
    "https://api.dicebear.com/9.x/identicon/svg?seed=#{ERB::Util.url_encode(username.to_s)}&backgroundColor=#{color}"
  end

  def refresh_fulfillment!(rep)
    completed = rep.fetch("_completedSales", rep["totalSales"]).to_i
    cancelled = rep.fetch("_cancelledSales", 0).to_i
    total = completed + cancelled
    return if total.zero?

    rep["fulfillmentRatePct"] = ((completed.to_f / total) * 100).round(1)
    rep["cancellationRatePct"] = ((cancelled.to_f / total) * 100).round(1)
  end

  def refresh_badges!(rep)
    badges = (trust_badges || []).dup
    badges |= ["Verified"] if role == "seller"
    if rep["technicalTrustScore"].to_i >= 90 && rep["totalSales"].to_i >= 5
      badges |= ["Pro Tech"]
    end
    if rep["fulfillmentRatePct"].to_f >= 95.0 && rep["totalSales"].to_i >= 3
      badges |= ["Top Seller"]
    end
    self.trust_badges = badges.uniq
  end
end
