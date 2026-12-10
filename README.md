# 🍏 DeskBloom

**Grow Pip, a little green apple buddy, one small habit at a time.**

DeskBloom is a browser habit companion for remote workers who sit at a computer all day. You pick one small, healthy habit (drink water, stretch, take a short walk, rest your eyes, or deep breathing) and how often you want a break: every **45, 60 or 90 minutes** during your working hours. Every workday your companion **Pip** starts as an apple seed. Each break you take ("I did it") grows Pip a step, with a little "ting". Take every break of the day and Pip becomes a fully grown **Crowned Apple** by the end of your day, with a celebration ringtone and confetti.

Built with **Ruby on Rails 8 (API)** and **React 19 (Vite)**, with RSpec and Vitest tests at **99%+ line coverage**.

---

## Features

| Feature | What it does |
|---|---|
| 🌱 **A new Pip every day** | Each workday Pip starts as a seed and grows through 6 stages: Apple Seed → Sprout → Sapling → Blossom → Baby Green Apple → **Crowned Apple**. Every "I did it" is one step; the last break of the day makes Pip fully grown. Original SVG character with CSS animations. |
| ⏰ **Break reminders** | Every **45, 60 or 90 minutes** between your start and end time (9-to-5 every hour = 7 breaks). Browser notification plus an on-page note. Only on workdays, and they stop once Pip is fully grown or you choose "Not today". |
| 📅 **After meetings (optional)** | Also nudges you a few minutes after each meeting, using **Google Calendar** (read-only, in the browser only: meetings and the Google token never reach the server). |
| 🎉 **Celebration** | The last break of the day plays a celebration ringtone with confetti and counts one more fully grown day. |
| 🔊 **Growth sounds + mute** | A small "ting" on every step, a fanfare on every new stage, the ringtone at the end. One click on 🔊 mutes them all. |
| ✅ **One-click check-in** | **I did it** (Pip dances and grows) · **Snooze** (the card shows "Snoozed until …", other reminders wait, and the reminder comes back after your snooze time; it survives a page reload and can be cancelled) · **Not today** (Pip gives you a hug and rests until your next workday). |
| ⏳ **One break per interval** | After **I did it**, the button stays visible but locked, with a countdown, until your reminder interval (45, 60 or 90 minutes) has passed. Then Pip says "It's time to …" with a soft ding (silent when sounds are muted) and a browser notification. The server enforces the same rule. |
| 🍏 **Pip does the break with you** | While the break timer runs, Pip acts out the same habit: sips from a little glass of water, stretches, marches along on a walk, closes their eyes for an eye break, or breathes in and out with a "Breathe in… Hold… Breathe out" count. |
| 👋 **Tap Pip** | Tap Pip for a wiggle, a soft "boop" (muted with sounds) and a short line that fits the moment: Pip's stage, your habit and the time of day. |
| 🌳 **Pip's orchard** | Every day Pip grows fully, a little Pip is planted in the orchard. It shows only the good days, with no streaks to lose. |
| 🔀 **Daily mix** | Add up to 4 more habits in Settings. They take turns with your main habit, one break at a time (for example 💧 → 🤸 → 👀 → and around again). The task card shows whose turn it is. |
| 🤫 **Quiet hours** | Pick a quiet time, such as lunch, with no reminders. Those slots drop out of the day, so the daily goal shrinks to match. |
| 🎯 **Focus mode** | In a meeting or deep work? Pause reminders for 30 minutes, 1 hour or 2 hours. Breaks can still be taken, and reminders come back on their own. |
| 🪑 **Seated stretch** | A sixth habit with gentle stretches you can do without leaving your chair, for wheelchair users and anyone with limited mobility. |
| 🔠 **Comfort settings** | Larger text and calmer motion (no bouncing or moving animations), saved on the device. The app also follows the system's "reduce motion" setting. |
| 🌍 **7 languages** | English (default), German, French, Italian, Spanish, Hindi and Telugu. Pick one in Settings → Comfort & language. Every screen, Pip's lines, the habits, the reports and error messages are translated; a test fails if any text is missing in any language. |
| 📲 **Installable** | A web app manifest, a Pip app icon and a small service worker, so DeskBloom can be installed from the browser and opens from the home screen or desktop like an app. |
| 🖥️ **Pip on your desktop** | A desktop app for Windows and Ubuntu (Electron). Pip sits in a corner of the screen, always on top, shows today's progress (🌱 2/7), and waves with a system notification when a break is due. Click Pip to open DeskBloom; drag the little bar to move Pip; right-click for the menu. |
| 🔔 **Remind me on my next workday** | After "Not today", Pip offers a browser notification at the first break of your next workday (Friday → Monday). |
| 📊 **Well-being reports** | **Today / This week / This month**: healthy breaks, minutes for yourself, fully grown days, consistency, active minutes (stretch + walk), estimated steps, glasses of water, eye breaks, mindful pauses, reflections, a breaks-per-day chart, and the change from the previous period. Pip only ever points out what went well. |
| 🗓️ **Made for workdays** | You set your working days and hours first. One habit per day: a habit stays for the day you pick it, and you can change it in Settings from the next day on (your breaks so far still count). |
| 📝 **Reflection note** | Optional: write down why you skipped, so you can see what gets in your way. |
| ⏱️ **Task timer + music** | Clear instructions (step by step for stretching), a countdown timer for your chosen duration, and optional calm music. |
| 🎵 **Generated sounds** | All music and sounds are made live with the **Web Audio API**: no audio files and no licence questions. |
| 📅 **Your week** | A 7-day strip: fully grown days, days with some breaks, rest days. No streaks and no guilt. |
| 🌬️ **Five screen-friendly habits** | Drink water, Stretch (step by step), Short walk, Rest your eyes, and **Deep breathing** (a 1-minute calming breath for long screen days, counted under "mind" in the reports). |
| ⚙️ **Settings** | Habit cards with tick boxes, duration, working hours and days, reminder interval, after-meetings, snooze, music, sounds, notifications, or start over. |
| 🧪 **Test mode** | Try any day and time without waiting: pretend it is another date and time, jump +1 hour, to the next workday or to a day off, shorten the wait between breaks to 1, 2 or 5 minutes, add 30 days of sample history for the reports, or reset today. On in development; in production only with `ENABLE_TEST_MODE=1`. |
| 🔒 **No account needed** | Onboarding creates an anonymous profile. The browser keeps a random device token in `localStorage`. No email, no password. |
| ♿ **Accessible** | ARIA roles and labels, keyboard-friendly buttons, and `prefers-reduced-motion` support. |

## Tech stack

- **Backend:** Ruby 3.4, Rails 8.1 (API mode), SQLite, `rack-cors`
- **Frontend:** React 19, Vite 8, plain CSS, Web Audio API, Notifications API
- **Testing:** RSpec, FactoryBot, Shoulda Matchers, SimpleCov · Vitest, React Testing Library, V8 coverage
- **Quality:** RuboCop (Rails Omakase), Brakeman, bundler-audit, GitHub Actions CI

## Architecture

```
deskbloom/
├── app/
│   ├── controllers/api/v1/   # profiles, habits, check_ins, reminders, reports, catalog
│   ├── models/               # Profile, Habit, CheckIn, HabitCatalog
│   └── services/             # MinionGrowth (daily stages), CheckInRecorder, WeekHistory, HabitReport
├── client/                   # React app (Vite)
│   └── src/
│       ├── components/       # Minion (Pip's SVG), Onboarding, Dashboard, TaskCard, Reports, Settings, ...
│       └── lib/              # api, audio, notifications, reminders, googleCalendar, time
└── spec/                     # RSpec: models, services, request specs
```

The React app is built into `public/`, and Rails serves it for every non-API path, so production runs as **one app on one port**.

### API (all JSON, under `/api/v1`, authenticated with the `X-Device-Token` header)

| Method | Path | Purpose |
|---|---|---|
| GET | `/catalog` | Habits and growth stages (no token needed) |
| POST | `/profile` | Onboarding: create profile and first habit, returns `device_token` |
| GET / PATCH / DELETE | `/profile` | Dashboard, update settings, delete all data |
| PATCH | `/habit` | Change duration or switch habit |
| POST / DELETE | `/habit/reminder` | Schedule or cancel "remind me tomorrow" |
| GET / POST | `/check_ins` | List, or record `done` / `skipped` |
| PATCH | `/check_ins/:id` | Add a reflection note |
| GET | `/report?period=day, week or month` | Well-being report with totals, body & mind, consistency, trend and highlights |
| POST | `/test_mode/sample_history` | Test mode: fill past workdays with sample breaks |
| DELETE | `/test_mode/today` | Test mode: clear today's answers |

The browser sends its time zone in `X-Time-Zone`, so "today" always matches the user's own day. In test mode it also sends `X-Test-Time`, the simulated time.

### Growth rules (`app/services/minion_growth.rb`)

The daily goal is the number of reminders in your working day (for example 09:00 to 17:00 every 60 minutes is 7 breaks). Pip starts each day as a seed, the last break of the day always makes Pip a **Crowned Apple**, and the breaks in between are spread over the four middle stages.

| Breaks done (7-break day) | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| Pip | Seed | Sprout | Sprout | Sapling | Blossom | Blossom | Baby Green Apple | **Crowned Apple** 🎉 |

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

Without a client ID, the app still works with the regular 45/60/90-minute reminders.

**Demo data:** `bin/rails db:seed` creates a profile (every day is a workday) whose Pip is one break away from fully grown, plus five full days of history for the reports.

## Testing different days (test mode)

Open the app in development and scroll to **🧪 Test mode** at the bottom of the main screen:

1. **Pretend it is** any date and time, then **Go**. A purple banner shows the simulated time; reminders, Pip and "today" all follow it.
2. **+1 hour**, **Next workday start** and **Next day off** move the clock quickly (for example: Monday 09:55, just before the first reminder).
3. **Add 30 days of sample history** to see full weekly and monthly reports.
4. **Reset today** clears today's breaks so Pip is a seed again.
5. **Real time** goes back to the real clock.
6. **Wait between breaks: 1 min / 2 min / 5 min** makes the next break open quickly after **I did it** (and shortens **Snooze** to the same time), so you can see the locked button, the countdown and the "It's time to …" alert without waiting 45 minutes. The number of breaks in a day stays the same. **Real** goes back to your reminder interval.

## Share it online (Cloudflare Tunnel)

To let testers open the app in their own browser, run it on your computer and share it through a free **Cloudflare quick tunnel**. No Cloudflare account is needed.

1. Install the tunnel tool once: `winget install Cloudflare.cloudflared`
2. Run:

   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\share.ps1
   ```

   It builds the React app, starts Rails in **production** mode, opens the tunnel and prints a link like `https://some-words.trycloudflare.com` (also saved in `log/share-url.txt`).
3. Send the link to your testers. It works while that window stays open. Press **Enter** to stop.

Good to know:

- Each run gives a **new link**. For a permanent address, use a named Cloudflare Tunnel with your own domain.
- **Test mode stays on** by default so testers can jump between days. Add `-NoTestMode` to hide it.
- Data is kept in `storage/production.sqlite3` on your computer, separate from development data.
- The link is https, so browser notifications work for testers too.

## Tests and coverage

```bash
bundle exec rspec                 # backend: 139 examples, coverage report in coverage/index.html
cd client && npm run coverage     # frontend: 216 tests, coverage report in client/coverage/index.html
```

| Suite | Tests | Line coverage | Branch coverage |
|---|---|---|---|
| Rails (RSpec + SimpleCov) | 139 | 99.6% | 98.9% |
| React (Vitest + V8) | 216 | 100% | 97.5% |

CI fails if backend line coverage drops below 95%, or frontend line coverage below 85%.

## Desktop app (Windows and Ubuntu)

**Download:** [DeskBloom 1.0.0 tester build](https://github.com/vaganuru/deskbloom/releases/tag/v1.0.0): Windows installer, Ubuntu .deb and AppImage.

The `desktop/` folder is a small Electron app with two windows that show the same DeskBloom web app:

- **Corner Pip** (`/?view=corner`): a see-through, always-on-top window in a corner of the screen. Click Pip to open DeskBloom, drag the bar above Pip to move it (the spot is remembered), right-click for the menu.
- **DeskBloom**: the full app in its own window. Closing it keeps Pip running in the corner.
- **Tray menu**: open DeskBloom, show or hide Pip, move Pip to another corner, start with the computer, quit.

In the desktop app the corner Pip sends the reminders (a wave, a system notification and the soft chime), so they don't come twice. The two windows share the same device, so a break done in the full app updates Pip straight away.

```bash
cd desktop
npm install
npm start                      # needs DeskBloom running, by default on http://localhost:3000
DESKBLOOM_URL=https://your-server npm start
npm test                       # helper tests (corner position, settings, autostart)
npm run dist:win               # Windows installer: dist/DeskBloom Setup 1.0.0.exe
npm run dist:linux             # Ubuntu: AppImage and .deb (build this on Linux)
```

- **Server address:** right-click Pip → **Change server address…** and paste the link (DeskBloom checks it answers first). `DESKBLOOM_URL` also works for developers.

### Share with testers

1. Keep DeskBloom running and reachable, for example with the Cloudflare tunnel (see "Share it online").
2. Build the address into the installers, so testers don't have to type it:
   - **Windows, on this computer:** `cd desktop`, `npm run share -- https://your-link.trycloudflare.com`, then `npm run dist:win`. The installer is `desktop/dist/DeskBloom Setup 1.0.0.exe`.
   - **Windows and Ubuntu, on GitHub:** Actions → CI → **Run workflow**, paste the link into "DeskBloom server address", run. The installers are under the run's **Artifacts**.
3. Send testers the installer. Windows: "More info" → "Run anyway" (the app isn't code-signed). Ubuntu: `sudo apt install ./deskbloom-desktop_1.0.0_amd64.deb`, or make the AppImage executable and run it.
4. If the link changes (a quick tunnel gets a new address when it restarts), testers right-click Pip → **Change server address…** and paste the new one.
- **Installers from CI:** every push builds the Windows installer and the Ubuntu AppImage and .deb, under "Artifacts" in the GitHub Actions run.
- **Not code-signed yet:** Windows shows a SmartScreen warning ("More info" → "Run anyway"). Signing needs a code-signing certificate.
- **Ubuntu tray icon:** GNOME needs the "AppIndicator" extension to show tray icons (Ubuntu includes it). Pip in the corner works either way.

## Translations

The English text is the key in both apps, so code stays readable: `t('Next')` in React and `Lingo.t("Drink water")` in Rails.

- Browser text: `client/src/locales/<language>.json`
- Server text (habits, growth stages, reports, errors): `config/lingo/<language>.yml`
- The app sends the chosen language in the `X-Language` header.
- `client/src/locales/locales.test.js` and `spec/models/lingo_spec.rb` check that every text exists in every language, with the same `{placeholders}`.

The translations were written with AI help. Before a public release, ask a native speaker to review each language.

## Notes

- **Browser notifications** need the user's permission and work while the app's tab is open (even in the background). If notifications are blocked, Pip shows the reminder on the page.
- Browsers only allow sound after a click, so every sound starts from a button press.

## Background

Built as the course project for a Project Management with AI course (Sprints 1 and 2). The features follow the team's Jira user stories: onboarding, browser companion, one-click check-in, habit set-up, and music.
