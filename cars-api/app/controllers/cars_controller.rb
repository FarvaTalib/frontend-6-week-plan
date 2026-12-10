class CarsController < ApplicationController
  FIELDS = %i[id title make body km price location vin].freeze

  before_action :simulate_network, if: -> { Rails.env.development? }
  before_action :set_car, only: %i[ show update destroy ]

  # GET /cars?q=toyota
  def index
    @cars = Car.order(:id)
    @cars = @cars.where("title LIKE ?", "%#{Car.sanitize_sql_like(params[:q])}%") if params[:q].present?

    render json: serialize(@cars)
  end

  # GET /cars/1
  def show
    render json: serialize(@car)
  end

  # POST /cars
  def create
    @car = Car.new(car_params)

    if @car.save
      render json: serialize(@car), status: :created, location: @car
    else
      render json: { errors: @car.errors }, status: :unprocessable_content
    end
  end

  # PATCH/PUT /cars/1
  def update
    if @car.update(car_params)
      render json: serialize(@car)
    else
      render json: { errors: @car.errors }, status: :unprocessable_content
    end
  end

  # DELETE /cars/1
  def destroy
    @car.destroy!
  end

  private
    def set_car
      @car = Car.find(params.expect(:id))
    end

    def car_params
      params.expect(car: [ :title, :make, :body, :km, :price, :location, :vin ])
    end

    def serialize(record)
      record.as_json(only: FIELDS)
    end

    def simulate_network
      sleep params[:delay].to_f.clamp(0, 5) if params[:delay].present?
      head :service_unavailable if params[:fail].present?
    end
end
