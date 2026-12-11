class ApplicationController < ActionController::API
  before_action :simulate_network, if: -> { Rails.env.development? }

  private
    def simulate_network
      sleep params[:delay].to_f.clamp(0, 5) if params[:delay].present?
      head :service_unavailable if params[:fail].present?
    end
end
