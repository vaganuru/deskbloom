# 🍏 DeskBloom

**Grow Pip, a little green apple buddy, one small habit at a time.**

DeskBloom is a habit companion for remote workers who sit at a computer all day. You pick one small, healthy habit (drink water, stretch, take a short walk, rest your eyes, or deep breathing) and how often you want a break: every **45, 60 or 90 minutes** during your working hours. Every workday your companion **Pip** starts as an apple seed. Each break you take ("I did it") grows Pip a step, with a little "ting". Take every break of the day and Pip becomes a fully grown **Crowned Apple** by the end of your day, with a celebration ringtone and confetti.

**Private by design:** everything DeskBloom knows stays on your own device. It needs no account and no server, and works offline.

Built with **React 19 (Vite)** and an on-device engine, a desktop app in **Electron**, and the original **Ruby on Rails 8** API kept for a future optional sync. Tested with Vitest and RSpec at **99%+ line coverage**.

---

## Features

| Feature | What it does |
|---|---|
| 🌱 **A new Pip every day** | Each workday Pip starts as a seed and grows through 6 stages: Apple Seed → Sprout → Sapling → Blossom → Baby Green Apple → **Crowned Apple**. Every "I did it" is one step; the last break of the day makes Pip fully grown. Original SVG character with CSS animations. |
| ⏰ **Break reminders** | Every **45, 60 or 90 minutes** between your start and end time (9-to-5 every hour = 7 breaks). Browser notification plus an on-page note. Use DeskBloom after hours and the reminders follow you: the next one comes one interval after you open the app (if you had no break yet that day) or after your **I did it**. Leave one unanswered and the evening stays quiet. Only on workdays, and they stop once Pip is fully grown or you choose "Not today". |
| 📅 **After meetings (optional)** | Also nudges you a few minutes after each meeting, using **Google Calendar** (read-only, on the device only: meetings and the Google token never leave it). Web version only, and shown only when a Google client ID is set. |
| 🎉 **Celebration** | The last break of the day plays a celebration ringtone with confetti and counts one more fully grown day. |
| 🔊 **Growth sounds + mute** | A small "ting" on every step, a fanfare on every new stage, the ringtone at the end. One click on the speaker button mutes them all. |
| ✅ **One-click check-in** | **I did it** (Pip dances and grows) · **Snooze** (the card shows "Snoozed until …", other reminders wait, and the reminder comes back after your snooze time; it survives a page reload and can be cancelled) · **Not today** (Pip gives you a hug and rests until your next workday). |
| ⏳ **One break per interval** | After **I did it**, the button stays visible but locked, with a countdown, until your reminder interval (45, 60 or 90 minutes) has passed. Then Pip says "It's time to …" with a soft ding (silent when sounds are muted) and a browser notification. The app's engine enforces the same rule. |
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
| 📴 **Works offline, private by design** | Profile, habits, breaks and reports live only on the device (in `localStorage`). DeskBloom's engine runs inside the app, so there is no server to keep online and nothing leaves the device. |
| 🖥️ **Pip on your desktop** | A desktop app for Windows, Mac and Ubuntu (Electron), with the whole app inside: no server, no internet needed. Pip sits in a corner of the screen, always on top, shows today's progress (🌱 2/7), and waves with a system notification when a break is due. Click Pip to open DeskBloom; drag the little bar to move Pip; right-click for the menu. |
| 🔔 **Remind me on my next workday** | After "Not today", Pip offers a browser notification at the first break of your next workday (Friday → Monday). |
| 📊 **Well-being reports** | **Today / This week / This month**: healthy breaks, minutes for yourself, fully grown days, consistency, active minutes (stretch + walk), estimated steps, glasses of water, eye breaks, mindful pauses, reflections, a breaks-per-day chart, and the change from the previous period. Pip only ever points out what went well. |
| 🗓️ **Made for workdays** | You set your working days and hours first. One habit per day: a habit stays for the day you pick it, and you can change it in Settings from the next day on (your breaks so far still count). |
| 💾 **Backup file** | Settings → Backup saves everything (progress, habits, notes and settings) to one file, and restores it after the browser's data is cleared or on another computer. A new device can restore from the first welcome screen. The file is checked before anything is replaced, and it is never sent anywhere. |
| 📝 **Reflection note** | Optional: write down why you skipped, so you can see what gets in your way. |
| ⏱️ **Task timer + music** | Clear instructions (step by step for stretching), a countdown timer for your chosen duration, and optional calm music. |
| 🎵 **Generated sounds** | All music and sounds are made live with the **Web Audio API**: no audio files and no licence questions. |
| 📅 **Your week** | A 7-day strip: fully grown days, days with some breaks, rest days. No streaks and no guilt. |
| 🌬️ **Five screen-friendly habits** | Drink water, Stretch (step by step), Short walk, Rest your eyes, and **Deep breathing** (a 1-minute calming breath for long screen days, counted under "mind" in the reports). |
| ⚙️ **Settings** | Habit cards with tick boxes, duration, working hours and days, reminder interval, after-meetings, snooze, music, sounds, notifications, or start over. |
| 🧪 **Test mode** | Try any day and time without waiting: pretend it is another date and time, jump +1 hour, to the next workday or to a day off, shorten the wait between breaks to 1, 2 or 5 minutes, add 30 days of sample history for the reports, or reset today. On in development and in tester builds (`vite build --mode tester`, which sets `VITE_TEST_MODE=1`); off for everyone else, in the web build and the desktop installers. A pretend clock left behind by a tester build is removed at the first start. |
| 🔒 **No account needed** | Onboarding creates an anonymous profile on the device. No email, no password, no server. |
| ♿ **Accessible** | ARIA roles and labels, keyboard-friendly buttons, and `prefers-reduced-motion` support. |

## Tech stack

- **App:** React 19, Vite 8, plain CSS (colours, font and corners are variables at the top of `client/src/styles.css`), the bundled Figtree font, Web Audio API, Notifications API, and an on-device engine (`client/src/engine`) that keeps all data in `localStorage`
- **Desktop:** Electron (Windows NSIS installer, Ubuntu AppImage and .deb)
- **Server (optional):** Ruby 3.4, Rails 8.1 (API mode), SQLite. It serves the web version's files; the app no longer calls its API, which stays for a future optional sync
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
│       ├── engine/           # on-device engine: profile rules, growth, check-ins, week, orchard, reports
│       └── lib/              # api (calls the engine), audio, notifications, reminders, googleCalendar, time
├── desktop/                  # Electron app; carries the built React app in web/
└── spec/                     # RSpec: models, services, request specs
```

### On-device engine (`client/src/engine`)

The app's requests (`api.dashboard()`, `api.checkIn('done')`, …) are answered by the engine on the device, not over the network. It follows the same routes and rules as the Rails API below (the tests in `engine.test.js` mirror the RSpec request specs), and stores the profile, habits and check-ins as one JSON entry, `deskbloom-data`, in `localStorage`. Dates use the device's own time zone; in test mode the simulated clock decides what "today" is.

The React app can still be built into `public/` and served by Rails as a plain website.

### Rails API (kept for a future optional sync; all JSON, under `/api/v1`, authenticated with the `X-Device-Token` header)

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

### Team orchards (server part; the app does not use it yet)

A team's breaks grow one shared tree a week. The server only ever gets one number a week from each device, sent with a random code.

| Method | Path | Header | Purpose |
|---|---|---|---|
| GET | `/orchard/invite?invite_code=` | | The team's name, before joining |
| POST | `/orchard/join` | | Join with an `invite_code`, returns the device's `member_code` once |
| GET | `/orchard` | `X-Orchard-Code` | The team's trees, milestones and the weeks still open |
| PUT | `/orchard/weekly_number` | `X-Orchard-Code` | Send `week_start` (a Monday) and `breaks` (0 to 20) |
| DELETE | `/orchard/membership` | `X-Orchard-Code` | Leave, which also deletes a number not yet counted |
| GET | `/orchard/company` | `X-Company-Key` | Teams, invite codes and the company's rounded total |
| POST | `/orchard/company/teams` | `X-Company-Key` | Add a team (`name`, `time_zone`) |

- **Privacy rules** are in `app/services/orchard_rules.rb`: at least 5 sharers, 20 breaks a person and totals rounded to 25. Totals under 25 are not shown.
- **Closing a week:** each Monday at 10:00 in the team's time zone, `CloseOrchardWeeks` saves the tree and the rounded total, then deletes the weekly numbers. It runs when someone opens the orchard. On a hosted server, also schedule `bin/rails orchard:close_weeks` every 15 minutes, so numbers are deleted even if nobody does.
- **Add a company:** `bin/rails 'orchard:add_company[Example Ltd]'` prints its private key once.
- **Hosting only orchards:** set `ORCHARD_ONLY=1` to turn the habit API off.
- **Logs and backups:** orchard requests are left out of the Rails logs. A web server or proxy in front needs the same setting, and backups must leave out the `weekly_numbers` table.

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

Without a client ID, and in the desktop app (Google's sign-in only accepts web pages), the option is hidden and the regular 45/60/90-minute reminders are used.

**Demo data:** `bin/rails db:seed` creates a profile (every day is a workday) whose Pip is one break away from fully grown, plus five full days of history for the reports.

## Testing different days (test mode)

Open the app in development (or start the desktop app with `npm run start:tester` in `desktop/`) and scroll to **Test mode** at the bottom of the main screen:

1. **Pretend it is** any date and time, then **Go**. A purple banner shows the simulated time; reminders, Pip and "today" all follow it. The app keeps pretending the next time you open it, until you press **Go back to real time** under the banner.
2. **+1 hour**, **Next workday start** and **Next day off** move the clock quickly (for example: Monday 09:55, just before the first reminder).
3. **Add 30 days of sample history** to see full weekly and monthly reports.
4. **Reset today** clears today's breaks so Pip is a seed again.
5. **Real time** goes back to the real clock.
6. **Wait between breaks: 1 min / 2 min / 5 min** makes the next break open quickly after **I did it** (and shortens **Snooze** to the same time), so you can see the locked button, the countdown and the "It's time to …" alert without waiting 45 minutes. The number of breaks in a day stays the same. **Real** goes back to your reminder interval.

## Permanent website (GitHub Pages)

The web version lives at **https://vaganuru.github.io/deskbloom/**. It needs no computer of yours to stay on: `.github/workflows/website.yml` builds the React app and publishes it after every merge to `main`.

Set up once: in the repository's **Settings > Pages**, choose **GitHub Actions** as the *Source*. To publish again by hand, use **Actions > Website > Run workflow**.

Each visitor's data stays in their own browser and belongs to one address, so progress from another link has to be moved with a backup file (**Settings** in the app).

## Share it online (Cloudflare Tunnel)

To let testers open the web version in their own browser, run it on your computer and share it through a free **Cloudflare quick tunnel**. No Cloudflare account is needed. The server only hands out the app's files: each tester's data stays in their own browser.

1. Install the tunnel tool once: `winget install Cloudflare.cloudflared`
2. Run:

   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\share.ps1
   ```

   It builds the React app, starts Rails in **production** mode, opens the tunnel and prints a link like `https://some-words.trycloudflare.com` (also saved in `log/share-url.txt`).
3. Send the link to your testers. It works while that window stays open. Press **Enter** to stop.

Good to know:

- Each run gives a **new link**. For an address that stays the same, use the [permanent website](#permanent-website-github-pages).
- **Test mode is off.** Add `-TestMode` when testers should be able to jump between days.
- Testers' data stays in their own browser; nothing is stored on your computer.
- The link is https, so browser notifications work for testers too.

## Tests and coverage

```bash
bundle exec rspec                 # backend: 170 examples, coverage report in coverage/index.html
cd client && npm run coverage     # app and engine: 339 tests, coverage report in client/coverage/index.html
```

| Suite | Tests | Line coverage | Branch coverage |
|---|---|---|---|
| Rails (RSpec + SimpleCov) | 170 | 99.7% | 98.5% |
| React + engine (Vitest + V8) | 339 | 99.6% | 96.7% |

CI fails if backend line coverage drops below 95%, or frontend line coverage below 85%.

## Desktop app (Windows, Mac and Ubuntu)

**Download:** [DeskBloom 1.3.0](https://github.com/vaganuru/deskbloom/releases/tag/v1.3.0) (works offline): Windows installer, Mac .dmg (Apple chip `arm64`, Intel `x64`), Ubuntu .deb and AppImage.

The `desktop/` folder is a small Electron app. It carries the DeskBloom app inside (built from `client/` into `desktop/web/`) and serves it from `app://deskbloom/`, so it needs **no server and no internet**: each person's data stays on their own computer. Two windows show the app:

- **Corner Pip** (`/?view=corner`): a see-through, always-on-top window in a corner of the screen. Click Pip to open DeskBloom, drag the bar above Pip to move it (the spot is remembered), right-click for the menu.
- **DeskBloom**: the full app in its own window. Closing it keeps Pip running in the corner.
- **Tray menu**: open DeskBloom, show or hide Pip, move Pip to another corner, start with the computer, quit.

In the desktop app the corner Pip sends the reminders (a wave, a system notification and the soft chime), so they don't come twice. The two windows share the same saved data, so a break done in the full app updates Pip straight away.

```bash
cd client && npm install && cd ../desktop
npm install
npm start                      # builds the app into web/ and starts DeskBloom
npm test                       # helper tests (corner position, settings, app files, autostart)
npm run dist:win               # Windows installer: dist/DeskBloom Setup <version>.exe
npm run dist:linux             # Ubuntu: AppImage and .deb (build this on Linux)
npm run dist:mac               # Mac: dist/DeskBloom-<version>-arm64.dmg and -x64.dmg (build this on a Mac)
```

The installers have no test mode. To try other days on the desktop, run `npm run start:tester`.

### Share the installers

1. Build the installers: `npm run dist:win` on Windows, or on GitHub: Actions → CI → **Run workflow**. The installers are under the run's **Artifacts**.
2. Send people the installer. Windows: "More info" → "Run anyway" (the app isn't code-signed). Mac: open the .dmg, drag DeskBloom to Applications, then Open Anyway once (see below). Ubuntu: `sudo apt install ./deskbloom_<version>_amd64.deb`, or make the AppImage executable and run it.
3. That's all: no server to keep running and no link that can change.

To publish a download link, make a GitHub release with a new tag such as `v1.3.1` (bump `desktop/package.json` first). CI then builds the installers and adds them to the release.
- **Installers from CI:** every push builds the Windows installer, the Mac .dmg files and the Ubuntu AppImage and .deb, under "Artifacts" in the GitHub Actions run.
- **Not code-signed yet:** Windows shows a SmartScreen warning ("More info" → "Run anyway"). Signing needs a code-signing certificate.
- **Mac, first start:** the Mac app is not signed by Apple, so macOS says it can't check DeskBloom. Drag DeskBloom to Applications, open it once, then System Settings → Privacy & Security → **Open Anyway**. If macOS says the app is "damaged", run `xattr -cr /Applications/DeskBloom.app` in Terminal. Removing the warning needs an Apple Developer account for signing and notarization.
- **Mac, start with my computer:** macOS opens the full app at login too, not only Pip.
- **Ubuntu tray icon:** GNOME needs the "AppIndicator" extension to show tray icons (Ubuntu includes it). Pip in the corner works either way.

## Translations

The English text is the key, so code stays readable: `t('Next')`.

- All app text, including habits, growth stages, reports and messages from the engine: `client/src/locales/<language>.json`. Texts kept as data use `mark('…')` and are translated where they are shown.
- The Rails API keeps its own copy in `config/lingo/<language>.yml`.
- `client/src/locales/locales.test.js` and `spec/models/lingo_spec.rb` check that every text exists in every language, with the same `{placeholders}`.

The translations were written with AI help. Before a public release, ask a native speaker to review each language.

## Notes

- **Browser notifications** need the user's permission and work while the app's tab is open (even in the background). If notifications are blocked, Pip shows the reminder on the page.
- Browsers only allow sound after a click, so every sound starts from a button press.

## Background

Built as the course project for a Project Management with AI course (Sprints 1 and 2). The features follow the team's Jira user stories: onboarding, browser companion, one-click check-in, habit set-up, and music.
