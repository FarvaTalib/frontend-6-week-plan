class Car < ApplicationRecord
  BODIES = %w[Sedan SUV Hatchback Coupe Pickup].freeze

  normalizes :vin, with: ->(vin) { vin.strip.upcase }

  after_commit { ActionCable.server.broadcast("cars", { id: id, action: destroyed? ? "destroyed" : (previously_new_record? ? "created" : "updated") }) }

  validates :title, length: { minimum: 3 }
  validates :make, :location, presence: true
  validates :body, inclusion: { in: BODIES }
  validates :price, numericality: { only_integer: true, greater_than_or_equal_to: 1000 }
  validates :km, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
  validates :vin, format: { with: /\A[A-HJ-NPR-Z0-9]{17}\z/, message: "must be 17 letters or digits (no I, O or Q)" }, uniqueness: true
end
