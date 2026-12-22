# Team orchards: a team's breaks grow one shared tree a week. Members have no name, email or
# timestamps, and their weekly numbers are deleted once the week's total is worked out.
class CreateTeamOrchards < ActiveRecord::Migration[8.1]
  def change
    create_table :companies do |t|
      t.string :name, null: false
      t.string :key_digest, null: false, index: { unique: true }
      t.timestamps
    end

    create_table :teams do |t|
      t.references :company, null: false, foreign_key: true
      t.string :name, null: false
      t.string :time_zone, null: false
      t.string :invite_code, null: false, index: { unique: true }
      t.boolean :opened, null: false, default: false
      t.timestamps
    end

    create_table :team_members do |t|
      t.references :team, null: false, foreign_key: true
      t.string :code_digest, null: false, index: { unique: true }
    end

    create_table :weekly_numbers do |t|
      t.references :team_member, null: false, foreign_key: true, index: false
      t.date :week_start, null: false
      t.integer :breaks, null: false
      t.index %i[team_member_id week_start], unique: true
    end

    create_table :team_trees do |t|
      t.references :team, null: false, foreign_key: true, index: false
      t.date :week_start, null: false
      t.string :kind, null: false
      t.integer :about_breaks
      t.index %i[team_id week_start], unique: true
    end
  end
end
