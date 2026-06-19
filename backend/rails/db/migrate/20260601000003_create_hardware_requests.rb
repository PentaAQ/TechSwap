class CreateHardwareRequests < ActiveRecord::Migration[7.1]
  def change
    create_table :hardware_requests do |t|
      t.string  :public_id,         null: false, index: { unique: true }
      t.string  :title,             null: false
      t.text    :description,       null: false
      t.json    :requested_specs,   null: false
      t.string  :author_username,   null: false
      t.string  :author_avatar,     default: ""
      t.decimal :budget_max,        precision: 10, scale: 2, null: false
      t.integer :offers,            default: 0, null: false
      t.string  :status,            null: false, default: "Open"
      t.timestamps
    end
  end
end
