module AccessToken
  def self.ttl
    ENV.fetch("ACCESS_TOKEN_TTL", 300).to_i.seconds
  end

  def self.issue(user)
    verifier.generate({ "user_id" => user.id }, expires_in: ttl, purpose: :access)
  end

  def self.user_id(token)
    verifier.verified(token.to_s, purpose: :access)&.dig("user_id")
  end

  def self.verifier
    Rails.application.message_verifier(:access_token)
  end
end
