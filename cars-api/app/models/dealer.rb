class Dealer < ApplicationRecord
  CITIES = [ "Abu Dhabi", "Ajman", "Dubai", "Fujairah", "Ras Al Khaimah", "Sharjah", "Umm Al Quwain" ].freeze

  normalizes :email, with: ->(email) { email.strip.downcase }
  normalizes :phone, with: ->(phone) { phone.gsub(/[\s-]/, "") }
  normalizes :licence_number, with: ->(number) { number.strip }

  validates :name, length: { in: 2..80 }
  validates :city, inclusion: { in: CITIES }
  validates :email, format: { with: URI::MailTo::EMAIL_REGEXP }, uniqueness: true
  validates :phone, format: { with: /\A\+971\d{8,9}\z/, message: "must be a UAE number starting +971" }
  validates :licence_number, format: { with: /\A\d{6}\z/, message: "must be 6 digits" }, uniqueness: true
end
