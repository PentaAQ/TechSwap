class CreateUsers < ActiveRecord::Migration[7.1]
  def change
    create_table :users do |t|
      t.string  :public_id,   null: false, index: { unique: true }
      t.string  :username,    null: false, index: { unique: true }
      t.string  :email,       null: false, index: { unique: true }
      t.string  :role,        null: false, default: "buyer"
      t.string  :password_digest, null: false
      t.string  :avatar_url,   default: ""
      t.text    :bio,          default: ""
      t.json    :tech_stack,   null: false
      t.boolean :github_connected, default: false, null: false
      t.boolean :linkedin_connected, default: false, null: false
      t.json    :trust_badges, null: false
      t.json    :reputation,   null: false
      t.date    :member_since, null: false
      t.timestamps
    end
  end
end
