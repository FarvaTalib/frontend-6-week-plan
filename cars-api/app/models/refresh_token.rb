class RefreshToken < ApplicationRecord
  TTL = 7.days

  belongs_to :user

  scope :usable, -> { where(revoked_at: nil).where("expires_at > ?", Time.current) }

  def self.issue(user)
    token = SecureRandom.urlsafe_base64(32)
    create!(user: user, token_digest: digest(token), expires_at: TTL.from_now)
    token
  end

  def self.find_usable(token)
    usable.find_by(token_digest: digest(token.to_s))
  end

  def self.digest(token)
    OpenSSL::Digest::SHA256.hexdigest(token)
  end

  def revoke!
    update!(revoked_at: Time.current)
  end
end
