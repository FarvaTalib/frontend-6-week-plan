class CreateCars < ActiveRecord::Migration[8.1]
  def change
    create_table :cars do |t|
      t.string :title
      t.string :make
      t.string :body
      t.integer :km
      t.integer :price
      t.string :location

      t.timestamps
    end
  end
end
