class ApplicationController < ActionController::API
  before_action :simulate_network, if: -> { Rails.env.development? }
  before_action :authenticate!

  private
    def simulate_network
      sleep params[:delay].to_f.clamp(0, 5) if params[:delay].present?
      head :service_unavailable if params[:fail].present?
    end

    def authenticate!
      token = request.authorization.to_s[/\ABearer (.+)\z/, 1]
      @current_user = User.find_by(id: AccessToken.user_id(token)) if token
      render json: { error: token ? "token_expired" : "unauthorized" }, status: :unauthorized unless @current_user
    end

    def require_admin!
      render json: { error: "forbidden" }, status: :forbidden unless @current_user.admin?
    end
end
