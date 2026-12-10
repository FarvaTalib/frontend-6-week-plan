class AddVinToCars < ActiveRecord::Migration[8.1]
  def change
    add_column :cars, :vin, :string
    add_index :cars, :vin, unique: true
  end
end
