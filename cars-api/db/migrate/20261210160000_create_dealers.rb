class CreateDealers < ActiveRecord::Migration[8.1]
  def change
    create_table :dealers do |t|
      t.string :name, null: false
      t.string :city, null: false
      t.string :email, null: false
      t.string :phone, null: false
      t.string :licence_number, null: false

      t.timestamps
    end
    add_index :dealers, :email, unique: true
    add_index :dealers, :licence_number, unique: true
  end
end
