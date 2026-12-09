# 🍏 Mindful Minion

**Grow a green apple minion, one small habit at a time.**

Mindful Minion is a browser habit companion for remote workers. You pick one small, healthy habit (drink water, stretch, take a short walk, rest your eyes). Your companion **Pip** starts as an apple seed. Every time you click **"I did it"**, Pip grows. When Pip is fully grown, the app celebrates with a ringtone and confetti.

Built with **Ruby on Rails 8 (API)** and **React 19 (Vite)**, with RSpec and Vitest tests at **99%+ line coverage**.

---

## Features

| Feature | What it does |
|---|---|
| 🌱 **Growing minion** | Pip grows through 6 stages: Apple Seed → Sprout → Sapling → Blossom → Baby Green Apple → **Green Apple Minion** (each one is an original SVG character with CSS animations). |
| 🎉 **Celebration** | Reaching the last stage plays a celebration ringtone with confetti, then you can **plant a new seed** and count how many minions you've grown. |
| ✅ **One-click check-in** | **I did it** (Pip dances and grows) · **Snooze** (reminds you again after your snooze time) · **Not today** (Pip gives you a hug). |
| 🔔 **Remind me tomorrow** | After "Not today", Pip offers a **browser notification** for tomorrow at your reminder time. |
| ⏰ **Flexible reminders** | Choose how Pip nudges you: **once a day**, **3 times a day**, **every 90 minutes** (30 to 120 can be set), or **after your meetings** using **Google Calendar**. Reminders only come on workdays, during working hours, and stop once you have checked in. |
| 📅 **Google Calendar** | Read-only, in the browser only: Pip reads today's meeting end times and nudges you a few minutes after each meeting. Meetings and the Google token never reach the server. |
| 🗓️ **Made for workdays** | You set your working days and hours first. Check-ins are only open on workdays, with **one answer per day** (one habit, once a day), so growth shows real days of practice. |
| 📝 **Reflection note** | Optional: write down why you skipped, so you can see what gets in your way. |
| ⏱️ **Task timer + music** | One clear instruction, a countdown timer for your chosen duration, and optional calm music. |
| 🎵 **Generated sounds** | All music (task loop, "I did it" chime, level-up and celebration ringtone) is made live with the **Web Audio API**: no audio files and no licence questions. |
| 📅 **Your week** | A 7-day strip. Missed workdays show quietly as "Not today", with no streaks and no guilt. |
| ⚙️ **Settings** | Change habit (past check-ins stay and the minion keeps its growth), duration, working hours, workdays, reminder time, snooze, music, notifications, or start over. |
| 🔒 **No account needed** | Onboarding creates an anonymous profile. The browser keeps a random device token in `localStorage`. No email, no password. |
| ♿ **Accessible** | ARIA roles and labels, keyboard-friendly buttons, and `prefers-reduced-motion` support. |

## Tech stack

- **Backend:** Ruby 3.4, Rails 8.1 (API mode), SQLite, `rack-cors`
- **Frontend:** React 19, Vite 8, plain CSS, Web Audio API, Notifications API
- **Testing:** RSpec, FactoryBot, Shoulda Matchers, SimpleCov · Vitest, React Testing Library, V8 coverage
- **Quality:** RuboCop (Rails Omakase), Brakeman, bundler-audit, GitHub Actions CI

## Architecture

```
minion-app/
├── app/
│   ├── controllers/api/v1/   # profiles, habits, check_ins, reminders, catalog
│   ├── models/               # Profile, Habit, CheckIn, HabitCatalog
│   └── services/             # MinionGrowth (stage rules), CheckInRecorder, WeekHistory
├── client/                   # React app (Vite)
│   └── src/
│       ├── components/       # Minion (SVG), Onboarding, Dashboard, TaskCard, SkipPanel, Celebration, Settings, ...
│       └── lib/              # api, audio, notifications, time
└── spec/                     # RSpec: models, services, request specs
```

The React app is built into `public/`, and Rails serves it for every non-API path, so production runs as **one app on one port**.

### API (all JSON, under `/api/v1`, authenticated with the `X-Device-Token` header)

| Method | Path | Purpose |
|---|---|---|
| GET | `/catalog` | Habits and minion stages (no token needed) |
| POST | `/profile` | Onboarding: create profile and first habit, returns `device_token` |
| GET / PATCH / DELETE | `/profile` | Dashboard, update settings, delete all data |
| PATCH | `/habit` | Change duration or switch habit |
| POST | `/habit/harvest` | Plant a new seed after the minion is fully grown |
| POST / DELETE | `/habit/reminder` | Schedule or cancel "remind me tomorrow" |
| GET / POST | `/check_ins` | List, or record `done` / `skipped` |
| PATCH | `/check_ins/:id` | Add a reflection note |

The browser sends its time zone in `X-Time-Zone`, so "today" always matches the user's own day.

### Growth rules (`app/services/minion_growth.rb`)

| Level | Stage | "I did it" clicks needed |
|---|---|---|
| 1 | Apple Seed | 0 |
| 2 | Sprout | 1 |
| 3 | Sapling | 3 |
| 4 | Blossom | 5 |
| 5 | Baby Green Apple | 7 |
| 6 | **Green Apple Minion** 🎉 | 10 |

## Getting started

Requirements: Ruby 3.4.13+ and Node.js 22+.

```bash
# Backend
bundle install
bin/rails db:prepare

# Frontend
cd client && npm install && cd ..
```

**Development (two terminals, with hot reload):**

```bash
bin/rails server            # API on http://localhost:3000
cd client && npm run dev    # App on http://localhost:5173 (proxies /api to Rails)
```

**Single server:**

```bash
cd client && npm run build && cd ..   # builds into public/
bin/rails server                      # open http://localhost:3000
```

**Google Calendar (optional, for "after my meetings" reminders):**

1. In [Google Cloud Console](https://console.cloud.google.com/), create a project and enable the **Google Calendar API**.
2. Set up the **OAuth consent screen** (External, add yourself as a test user).
3. Create an **OAuth client ID** of type *Web application*, with authorised JavaScript origins `http://localhost:5173` and `http://localhost:3000`.
4. Copy `client/.env.example` to `client/.env.local` and set `VITE_GOOGLE_CLIENT_ID`, then rebuild (`npm run build`) or restart `npm run dev`.

Without a client ID, the app still works and "after my meetings" falls back to the daily reminder time.

**Demo data:** `bin/rails db:seed` creates a minion that is one click away from fully grown, so you can see the celebration right away.

## Tests and coverage

```bash
bundle exec rspec                 # backend: 85 examples, coverage report in coverage/index.html
cd client && npm run coverage     # frontend: 108 tests, coverage report in client/coverage/index.html
```

| Suite | Tests | Line coverage | Branch coverage |
|---|---|---|---|
| Rails (RSpec + SimpleCov) | 85 | 99.6% | 94% |
| React (Vitest + V8) | 108 | 99.8% | 98% |

CI fails if backend line coverage drops below 95%, or frontend line coverage below 85%.

## Notes

- **Browser notifications** need the user's permission and work while the app's tab is open (even in the background). If notifications are blocked, Pip shows the reminder on the page.
- Browsers only allow sound after a click, so every sound starts from a button press.

## Background

Built as the course project for a Project Management with AI course (Sprints 1 and 2). The features follow the team's Jira user stories: onboarding, browser companion, one-click check-in, habit set-up, and music.
