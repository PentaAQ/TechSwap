class CreateForumThreads < ActiveRecord::Migration[7.1]
  def change
    create_table :forum_threads do |t|
      t.string  :public_id,        null: false, index: { unique: true }
      t.string  :title,            null: false
      t.text    :body,             null: false
      t.string  :author_username,  null: false
      t.string  :author_avatar,    default: ""
      t.string  :category,         null: false
      t.json    :tags,             null: false
      t.integer :upvotes,          default: 0, null: false
      t.integer :replies,          default: 0, null: false
      t.timestamps
    end
  end
end
