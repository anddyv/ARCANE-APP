# Turning The Arcane Ascent into a real phone app

IMPORTANT: I wrote and tested the web code and the step-sync logic (with a fake phone health store).
I could NOT build or run the Android/iPhone app myself, so the native steps below are untested on a real
device. If a step fails, send me the exact error text and I'll fix it.

## 1. Why the website stops counting, and what the app does instead
A website can only read your phone's motion sensor while the page is open on screen. Chrome in the
background, or a sleeping screen, stops it. That is a browser rule.

Your phone also has its OWN step counter that runs all day, screen off, no app needed. The app reads
that total:
- Android: from Health Connect
- iPhone: from Apple Health

So steps are counted all day. Your rank, ring and feats update when you open the app (and every minute
while it's open). They do not update while the app is closed. The app does not run in the background.

Caveat: Health Connect only has steps if the phone records them. Android 14 and newer can count steps
on the device once an app has permission to read them. On older phones, Google Fit or Samsung Health
must be installed and recording.

## 2. What it costs
- Google Play: $25, paid once.
- Apple App Store: $99 per year.
- Both in year one: $124. Later years: $99 (Apple only).
- Android Studio and Xcode are free. Building for iPhone needs a Mac (or a paid cloud Mac service).
- Free apps pay no store commission. Prices checked July–August 2026, so confirm on the sign-up pages.
- Google rule for NEW personal accounts (made after 13 Nov 2023): before you can release publicly you
  must run a closed test with at least 12 testers for 14 days in a row. Plan about 3 weeks.
- You can test on your own Android phone for free, with no store account (Section 4).

## 3. Before you start
1. Install Node.js 18+ (nodejs.org). You already did.
2. Pick a unique app ID, like com.mirko.arcaneascent (lowercase, no spaces). Put it in
   capacitor.config.json as "appId". You cannot change it after publishing.
3. Install Android Studio (developer.android.com/studio). Open it once so it downloads its tools.
4. Edit privacypolicy.html: replace every [BRACKET]. Stores require a privacy policy for health data.
   Upload it to your GitHub Pages site too, because the store forms need a web link to it.

## 3b. EASIEST: let GitHub build the Android app file (no Android Studio)
This is untested: I could not run a real Android build. If a step fails, send me the error text.

1. Upload the WHOLE project to your GitHub repo, including the hidden folder .github (it holds
   .github/workflows/build-apk.yml) and the scripts folder. Easiest: on the repo page choose
   Add file > Upload files and drag in everything from the extracted zip, folders included.
   If the .github folder won't upload: Add file > Create new file, type the name
   .github/workflows/build-apk.yml (typing / makes folders), paste the file's contents, Commit.
2. Edit capacitor.config.json first: change "appId" to something unique, like com.yourname.arcaneascent.
3. Open the repo's Actions tab. If GitHub asks, click to enable workflows.
4. Click "Build Android APK" on the left, then Run workflow (green button) > Run workflow.
5. Wait about 5 to 10 minutes. A green tick means it worked, a red cross means it failed (open it and send me the red text).
6. Open the finished run, scroll to Artifacts, download arcane-ascent-apk, extract the zip: app-debug.apk is your app file.
7. Send app-debug.apk to your phone (WhatsApp to yourself, Google Drive, or a USB cable).
8. On the phone: tap the file, allow "Install unknown apps" for that app when asked, then Install.
   Android 13 or older: install "Health Connect by Android" from the Play Store first.
9. Open the app, sign up, tap "Sync steps from phone", allow the steps permission.

This is a debug build: fine for you and friends, NOT for the Play Store (that needs a signed release bundle, see section 6).
Google is rolling out developer verification for installed apps (started Sept 2026 in Brazil, Indonesia,
Singapore, Thailand; all countries in 2027). Check developer.android.com/developer-verification for what applies to you.

## 4. Build and run on your Android phone
Open a terminal INSIDE the project folder (type cmd in File Explorer's address bar).

    npm install
    npx cap add android
    npm run sync

Then:
1. Open android/variables.gradle and set:  minSdkVersion = 26
2. Open android/app/src/main/AndroidManifest.xml.
   - Add this to the <manifest ...> tag:  xmlns:tools="http://schemas.android.com/tools"
   - Inside <manifest>, next to the other uses-permission lines, paste the lines below. They keep
     ONLY "read steps" so Google doesn't ask you to justify 19 permissions you don't use:

    <uses-permission android:name="android.permission.health.WRITE_STEPS" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_DISTANCE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.WRITE_DISTANCE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_ACTIVE_CALORIES_BURNED" tools:node="remove" />
    <uses-permission android:name="android.permission.health.WRITE_ACTIVE_CALORIES_BURNED" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_HEART_RATE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.WRITE_HEART_RATE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_WEIGHT" tools:node="remove" />
    <uses-permission android:name="android.permission.health.WRITE_WEIGHT" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_SLEEP" tools:node="remove" />
    <uses-permission android:name="android.permission.health.WRITE_SLEEP" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_RESPIRATORY_RATE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.WRITE_RESPIRATORY_RATE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_OXYGEN_SATURATION" tools:node="remove" />
    <uses-permission android:name="android.permission.health.WRITE_OXYGEN_SATURATION" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_RESTING_HEART_RATE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.WRITE_RESTING_HEART_RATE" tools:node="remove" />
    <uses-permission android:name="android.permission.health.READ_HEART_RATE_VARIABILITY" tools:node="remove" />
    <uses-permission android:name="android.permission.health.WRITE_HEART_RATE_VARIABILITY" tools:node="remove" />

   (After building, Android Studio's "Merged Manifest" tab shows what ended up in the app. Remove any
   other android.permission.health.* line except READ_STEPS the same way.)
3. On your phone: Settings > About phone > tap "Build number" 7 times, then Settings > Developer options
   > turn on USB debugging. Plug the phone into your computer and accept the prompt.
4. In the terminal:  npx cap open android
5. Wait for Android Studio to finish loading (progress bar at the bottom), pick your phone at the top,
   press the green Run triangle.
6. Android 13 or older: install "Health Connect by Android" from the Play Store first.
7. In the app: sign up, tap "Sync steps from phone", allow the steps permission.

Whenever you change web files, run:  npm run sync   then Run again in Android Studio.

## 5. Build for iPhone (needs a Mac with Xcode)
    npm install
    npx cap add ios
    npm run sync
    npx cap open ios

In Xcode:
1. Click the "App" project > Signing & Capabilities: choose your Team (sign in with your Apple ID).
2. Click "+ Capability" and add HealthKit.
3. Open Info.plist and add these two keys with a sentence each:
   NSHealthShareUsageDescription  -> "Reads your step count to track your progress."
   NSHealthUpdateUsageDescription -> "Not used."
4. Plug in your iPhone and press Run.
A free Apple ID lets you install on your own phone, but it expires after 7 days. Publishing needs the
$99 membership. If you have no Mac, do Android first.

## 6. Publish on Google Play
1. Create a Play Console account (play.google.com/console), pay $25, verify your identity.
2. In Android Studio: Build > Generate Signed App Bundle > Android App Bundle. Create a keystore and BACK IT
   UP. If you lose it you cannot update the app.
3. In Play Console: Create app, then fill in: store listing (name, description, 512x512 icon,
   1024x500 banner, phone screenshots), privacy policy link, content rating, Data safety form
   (say you handle health/fitness data), and any health-permissions declaration Google asks for.
4. Upload the .aab to a CLOSED TESTING track. Add 12 testers and keep them opted in 14 days in a row.
5. Apply for production access, wait for review (can take about a week), then release.

## 7. Publish on the Apple App Store
1. Join the Apple Developer Program ($99/year) at developer.apple.com.
2. In App Store Connect create the app with your bundle ID (= the appId above).
3. In Xcode: Product > Archive > Distribute App to upload. Test with TestFlight.
4. Fill in: screenshots, description, privacy policy link, App Privacy answers (health data).
5. Submit for review.
Known requirement: Apple requires apps that let people create an account to also let them DELETE the
account inside the app. This app has no "Delete my account" button yet. Ask me and I'll add it BEFORE
you submit. Apple can also reject apps that are only a website in a wrapper; yours uses HealthKit,
which helps, but approval is never guaranteed.

## 8. Limits to know
- Progress is only refreshed when the app is open. No background updates or notifications yet.
- Accounts are saved on that phone only (local mode). A new phone starts fresh.
- Manual +500 buttons still work. Typed steps are kept and never double-counted with the phone total.
- The first sync only imports today. After that, each sync catches up missed days (up to 7).
