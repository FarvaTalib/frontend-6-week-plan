class DealersController < ApplicationController
  FIELDS = %i[id name city email phone licence_number].freeze

  before_action :require_admin!, only: %i[ update destroy ]
  before_action :set_dealer, only: %i[ show update destroy ]

  # GET /dealers?q=motors
  def index
    @dealers = Dealer.order(:name)
    @dealers = @dealers.where("name LIKE ?", "%#{Dealer.sanitize_sql_like(params[:q])}%") if params[:q].present?

    render json: serialize(@dealers)
  end

  # GET /dealers/1
  def show
    render json: serialize(@dealer)
  end

  # PATCH/PUT /dealers/1
  def update
    if @dealer.update(dealer_params)
      render json: serialize(@dealer)
    else
      render json: { errors: @dealer.errors }, status: :unprocessable_content
    end
  end

  # DELETE /dealers/1
  def destroy
    @dealer.destroy!
  end

  private
    def set_dealer
      @dealer = Dealer.find(params.expect(:id))
    end

    def dealer_params
      params.expect(dealer: [ :name, :city, :email, :phone, :licence_number ])
    end

    def serialize(record)
      record.as_json(only: FIELDS)
    end
end
