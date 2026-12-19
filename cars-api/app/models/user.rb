class User < ApplicationRecord
  ROLES = %w[admin viewer].freeze

  has_secure_password
  has_many :refresh_tokens, dependent: :delete_all

  normalizes :email, with: ->(email) { email.strip.downcase }

  validates :name, presence: true
  validates :email, presence: true, uniqueness: true
  validates :role, inclusion: { in: ROLES }

  def admin?
    role == "admin"
  end

  def as_session_json
    as_json(only: %i[id name role])
  end
end
