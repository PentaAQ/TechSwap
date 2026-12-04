# Eventos de reputación ya aplicados (paso 4). El índice único sobre event_id
# hace idempotente PATCH /users/:username/reputation: si Django reenvía el mismo
# evento (reintento u outbox), no se cuenta dos veces.
class CreateReputationEvents < ActiveRecord::Migration[7.1]
  def change
    create_table :reputation_events do |t|
      t.string     :event_id, null: false, index: { unique: true }
      t.references :user,     null: false, foreign_key: true
      t.string     :event,    null: false
      t.timestamps
    end
  end
end
