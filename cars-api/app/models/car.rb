class Car < ApplicationRecord
  BODIES = %w[Sedan SUV Hatchback Coupe Pickup].freeze

  validates :title, length: { minimum: 3 }
  validates :make, :location, presence: true
  validates :body, inclusion: { in: BODIES }
  validates :price, numericality: { only_integer: true, greater_than_or_equal_to: 1000 }
  validates :km, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
end
