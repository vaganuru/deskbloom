# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_12_10_000009) do
  create_table "check_ins", force: :cascade do |t|
    t.integer "habit_id", null: false
    t.date "on_date", null: false
    t.string "status", null: false
    t.text "note"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "duration_minutes", default: 0, null: false
    t.index ["habit_id", "on_date"], name: "index_check_ins_on_habit_id_and_on_date"
    t.index ["habit_id"], name: "index_check_ins_on_habit_id"
  end

  create_table "habits", force: :cascade do |t|
    t.integer "profile_id", null: false
    t.string "kind", null: false
    t.integer "duration_minutes", null: false
    t.boolean "active", default: true, null: false
    t.integer "minions_grown", default: 0, null: false
    t.datetime "remind_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.date "selected_on"
    t.index ["profile_id", "active"], name: "index_habits_on_profile_id_and_active"
    t.index ["profile_id"], name: "index_habits_on_profile_id"
  end

  create_table "profiles", force: :cascade do |t|
    t.string "device_token", null: false
    t.string "name"
    t.string "companion_name", default: "Pip", null: false
    t.string "work_start", default: "09:00", null: false
    t.string "work_end", default: "17:00", null: false
    t.string "workdays", default: "1,2,3,4,5", null: false
    t.integer "snooze_minutes", default: 15, null: false
    t.boolean "music_enabled", default: true, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "reminder_interval_minutes", default: 60, null: false
    t.integer "meeting_buffer_minutes", default: 5, null: false
    t.boolean "remind_after_meetings", default: false, null: false
    t.boolean "sounds_enabled", default: true, null: false
    t.integer "test_wait_minutes"
    t.string "mix_kinds", default: "", null: false
    t.string "quiet_start"
    t.string "quiet_end"
    t.index ["device_token"], name: "index_profiles_on_device_token", unique: true
  end

  add_foreign_key "check_ins", "habits"
  add_foreign_key "habits", "profiles"
end
