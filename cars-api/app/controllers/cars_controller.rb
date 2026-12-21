class CarsController < ApplicationController
  FIELDS = %i[id title make body km price location vin created_at].freeze
  SORTS = {
    "price-asc" => { price: :asc, id: :asc }, "price-desc" => { price: :desc, id: :asc },
    "km-asc" => { km: :asc, id: :asc }, "km-desc" => { km: :desc, id: :asc },
    "created_at-asc" => { created_at: :asc, id: :asc }, "created_at-desc" => { created_at: :desc, id: :desc }
  }.freeze

  before_action :require_admin!, only: %i[ create update destroy ]
  before_action :set_car, only: %i[ show update destroy ]

  # GET /cars?q=toyota&make=Kia&body=SUV&sort=price-asc&page=2&per_page=5
  def index
    @cars = Car.order(SORTS.fetch(params[:sort], :id))
    @cars = @cars.where("title LIKE ?", "%#{Car.sanitize_sql_like(params[:q])}%") if params[:q].present?
    @cars = @cars.where(make: params[:make]) if params[:make].present?
    @cars = @cars.where(body: params[:body]) if params[:body].present?

    response.headers["Total-Count"] = @cars.count.to_s
    @cars = paginate(@cars) if params[:per_page].present?

    render json: serialize(@cars)
  end

  # GET /cars/makes
  def makes
    render json: Car.distinct.order(:make).pluck(:make)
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

    def paginate(scope)
      per_page = params[:per_page].to_i.clamp(1, 50)
      page = [ params[:page].to_i, 1 ].max
      scope.limit(per_page).offset((page - 1) * per_page)
    end

    def serialize(record)
      record.as_json(only: FIELDS)
    end
end
