# The Arcane Ascent - step tracker (Goblin to Archmage)

## Files (keep ALL of them in one folder)
- index.html - sends visitors to Achieve.html (needed for GitHub Pages)
- Achieve.html - page structure. The only file that links to the others.
- Achieve.css - colours and layout (edit the variables at the top)
- Achieve.js - ranks, achievements, stats, drawing the screen
- StepCounter.js - counts steps with the phone's motion sensor
- Auth.js - sign up / log in / saving. Picks its mode automatically.
- NativeSteps.js - phone app only: reads the phone's own step counter
- privacypolicy.html - privacy policy template (needed for the app stores)
- copy-web.js, capacitor.config.json - build the phone app (see APP-GUIDE.md)
- APP-GUIDE.md - step-by-step: Android/iPhone app and store publishing
- manifest.webmanifest, sw.js, PWA.js, icon-192.png, icon-512.png - make the site installable ("Install app") and usable offline
- server.js - OPTIONAL backend for real accounts (run with: node server.js)
- package.json - lets hosts run the server with: npm start
- .gitignore - keeps users.json and secret.key out of GitHub

## How the files link (inside Achieve.html)
In <head>:            <link rel="stylesheet" href="Achieve.css">
End of <body>, in this order:
                      <script src="Achieve.js"></script>
                      <script src="StepCounter.js"></script>
                      <script src="Auth.js"></script>
server.js is NOT linked. It runs separately.

## Two ways to run it
1. GitHub Pages (or any plain web host): works on phones over https.
   Accounts and progress are saved on that device/browser only.
2. With server.js: real accounts saved on the server.
   Install Node.js 18+, open a terminal INSIDE this folder, run: node server.js
   then open http://localhost:3000

## What the app tracks
- Steps (built in, automatic counting or by hand)
- Rituals: your own habits. Tick-off or count, daily target, days of the week, mana per check-in.
- Quest Log: one-off milestones with an optional target date.
- Mana = steps/100 + finished rituals + completed quests (50 each). Mana decides your rank.
- Feats unlock automatically. Screens: Today, Quest Log, Feats (bottom menu).

## Add an achievement (Achieve.js, ACHIEVEMENTS list)
Copy the template block, give it a UNIQUE id (never rename later), write check():
    { id: "my-id", icon: "star", name: "Name", desc: "How to earn it",
      check: (stats, data) => stats.total >= 1000 },
stats you can use: today, total, bestDay, goalDays, streak, goalStreak, mana, rankIndex,
habitCount, checkins, bestHabitStreak, perfectDays, questsDone, byName["ritual name"].streak.
data has: goal, days, habits, logs, quests, unlocked.

## Add a new stat
Add a line in calculateStats() (e.g. averagePerDay), then use stats.averagePerDay
in a check(). To show it as a card, add an entry to STAT_CARDS.

## Change ranks
Edit RANKS at the top of Achieve.js: { name: "Wizard", at: 600000 }

## Step counter
Press "Start auto-counting" on a phone. Needs https:// or localhost, a motion
sensor, and the page open with the screen on. It is an estimate. Tune
STEP_SETTINGS.minThreshold in StepCounter.js (lower = more sensitive).
