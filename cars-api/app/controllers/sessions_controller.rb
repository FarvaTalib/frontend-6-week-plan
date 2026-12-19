class SessionsController < ApplicationController
  skip_before_action :authenticate!

  # POST /session { email, password }
  def create
    user = User.find_by(email: params[:email].to_s.strip.downcase)
    if user&.authenticate(params[:password].to_s)
      render json: tokens_for(user), status: :created
    else
      render json: { error: "invalid_credentials" }, status: :unauthorized
    end
  end

  # POST /session/refresh { refresh_token }: rotates the refresh token
  def refresh
    record = RefreshToken.find_usable(params[:refresh_token])
    return render json: { error: "invalid_refresh_token" }, status: :unauthorized unless record

    record.revoke!
    render json: tokens_for(record.user)
  end

  # DELETE /session { refresh_token }
  def destroy
    RefreshToken.find_usable(params[:refresh_token])&.revoke!
    head :no_content
  end

  private
    def tokens_for(user)
      {
        access_token: AccessToken.issue(user),
        expires_in: AccessToken.ttl.to_i,
        refresh_token: RefreshToken.issue(user),
        user: user.as_session_json
      }
    end
end
