/* =====================================================================
   StepCounter.js – counts steps with your phone's motion sensor
   ---------------------------------------------------------------------
   How it works
     1. The accelerometer measures shaking in all directions. We combine
        them into one strength value, so it works however the phone is held.
     2. We remove gravity (slow average) and smooth out jitter (fast average).
     3. Each footstep makes one bump. A bump counts as a step when it is
        big enough AND not too close to the last one.
     4. The bump size needed adapts to YOU: it follows your recent steps.
     5. Warm-up: counting only starts after a few steady steps in a row, so
        picking the phone up or shaking it doesn't add fake steps. Those
        first steps are added once walking is confirmed.

   LIMITS (these are browser rules, not bugs)
     - Needs a phone/tablet with a motion sensor (laptops have none).
     - Page must be on https:// or http://localhost.
     - The page must stay open with the screen ON. Browsers stop sensors
       when the screen turns off or the tab is hidden.
     - It is an ESTIMATE. Best results: phone in a trouser pocket, or held
       steadily. A bag or swinging arm gives weaker, less reliable bumps.
   ===================================================================== */

/* TUNING – change these if steps are missed or over-counted */
const STEP_SETTINGS = {
  minThreshold: 0.7,   // smallest bump (m/s²) that can be a step.
                       //   Missing steps? LOWER it (try 0.5).  Extra steps? RAISE it (try 1.2).
  peakFraction: 0.45,  // a bump must be this fraction of your recent average bump (0.3–0.6)
  minGapMs: 280,       // two steps can't be closer than this
  maxGapMs: 1500,      // a longer pause than this ends the walking streak
  warmupSteps: 4,      // steady steps needed before counting begins (higher = fewer fake steps)
  idleResetMs: 2500,   // no steps for this long = back to "waiting to walk"
};

let counting = false;
let sessionSteps = 0;      // steps counted since you pressed Start
let baseline = null;       // slow average of strength (≈ gravity)
let sig = 0;               // smoothed bump signal
let inPeak = false;        // are we currently inside a bump?
let peakMax = 0, peakTime = 0, peakStart = 0;
let avgPeak = 1.5;         // average size of your recent steps
let lastStepAt = 0;        // time of the last accepted bump
let streak = 0;            // steady bumps in a row
let prevGap = 0;           // time between the last two bumps (to check the rhythm)
let walking = false;       // true once warm-up is complete
let lastSample = 0;
let gotMotion = false;
let idleTimer = null;
let wakeLock = null;

const autoBtn = document.getElementById("auto-btn");
const autoStatus = document.getElementById("auto-status");
const autoBox = autoBtn.parentElement;

function setStatus(text) { autoStatus.textContent = text; }

function resetDetector() {
  baseline = null; sig = 0; inPeak = false; avgPeak = 1.5;
  lastStepAt = 0; streak = 0; prevGap = 0; walking = false; lastSample = 0;
}

/* Runs many times a second with fresh sensor readings. */
function onMotion(e) {
  if (!counting || document.hidden) return;
  const a = e.accelerationIncludingGravity;
  if (!a || a.x == null || a.y == null || a.z == null) return;
  gotMotion = true;

  const now = performance.now();
  const dt = lastSample ? Math.min((now - lastSample) / 1000, 0.2) : 0.016;
  lastSample = now;
  if (dt <= 0) return;

  const strength = Math.hypot(a.x, a.y, a.z);
  if (baseline === null) baseline = strength;
  baseline += (strength - baseline) * (1 - Math.exp(-dt / 1.0));   // remove gravity
  const bump = strength - baseline;
  sig += (bump - sig) * (1 - Math.exp(-dt / 0.06));                // smooth jitter

  const threshold = Math.max(STEP_SETTINGS.minThreshold, avgPeak * STEP_SETTINGS.peakFraction);

  if (!inPeak) {
    if (sig > threshold) { inPeak = true; peakMax = sig; peakTime = now; peakStart = now; }
  } else {
    if (sig > peakMax) { peakMax = sig; peakTime = now; }
    // the bump ends when the signal falls back down (or lasts suspiciously long)
    if (sig < threshold * 0.5 || now - peakStart > 800) {
      inPeak = false;
      onBump(peakMax, peakTime);
    }
  }
}

/* A finished bump: decide whether it is a step. */
function onBump(height, time) {
  const gap = time - lastStepAt;
  if (gap < STEP_SETTINGS.minGapMs) return;                 // too soon, same step
  if (gap > STEP_SETTINGS.maxGapMs) { streak = 0; prevGap = 0; walking = false; }   // pause broke the streak
  // While warming up, bumps must be evenly spaced like real walking. Random shaking isn't.
  if (!walking && prevGap && (gap < prevGap * 0.6 || gap > prevGap * 1.67)) streak = 0;
  prevGap = gap;

  lastStepAt = time;
  avgPeak = Math.min(6, Math.max(1, avgPeak * 0.9 + height * 0.1));
  streak++;

  if (walking) {
    countSteps(1);
  } else if (streak >= STEP_SETTINGS.warmupSteps) {
    walking = true;
    countSteps(streak);                                     // include the warm-up steps
  } else {
    setStatus("Listening… keep walking steadily.");
  }
}

/* Adds steps to the app right away (ring, rank, feats and saving all update). */
function countSteps(n) {
  sessionSteps += n;
  addSteps(n);                                              // addSteps() is in Achieve.js
  setStatus(`Counting… ${sessionSteps.toLocaleString()} steps this session`);
}

async function startCounting() {
  if (typeof DeviceMotionEvent === "undefined")
    return setStatus("This browser has no motion sensor. Try a phone.");
  if (!window.isSecureContext)
    return setStatus("Motion sensors need https:// or http://localhost.");

  // iPhones ask for permission. This must happen right after the tap.
  if (typeof DeviceMotionEvent.requestPermission === "function") {
    const answer = await DeviceMotionEvent.requestPermission();
    if (answer !== "granted")
      return setStatus("Permission denied. Allow motion access in Safari settings.");
  }

  sessionSteps = 0; gotMotion = false;
  resetDetector();
  counting = true;
  window.addEventListener("devicemotion", onMotion);
  idleTimer = setInterval(() => {                           // pause in walking = wait again
    if (walking && performance.now() - lastStepAt > STEP_SETTINGS.idleResetMs) {
      walking = false; streak = 0; prevGap = 0;
      setStatus(`Waiting for you to walk… (${sessionSteps.toLocaleString()} steps this session)`);
    }
  }, 500);
  autoBox.classList.add("counting");
  autoBtn.textContent = "⏸ Stop counting";
  setStatus("Listening… start walking, phone in pocket or hand.");
  keepScreenOn();

  setTimeout(() => {                        // no readings = no sensor (e.g. laptop)
    if (counting && !gotMotion) {
      stopCounting();
      setStatus("No motion detected. This device may not have a motion sensor.");
    }
  }, 3000);
}

function stopCounting() {
  counting = false;                         // onMotion ignores everything from now on
  window.removeEventListener("devicemotion", onMotion);
  clearInterval(idleTimer);
  resetDetector();
  autoBox.classList.remove("counting");
  autoBtn.textContent = "👣 Start auto-counting";
  if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
  setStatus(`Stopped. ${sessionSteps.toLocaleString()} steps counted this session.`);
}

/* Asks the phone not to sleep while counting (not supported everywhere). */
async function keepScreenOn() {
  try { wakeLock = await navigator.wakeLock.request("screen"); } catch (e) {}
}

/* Browsers stop motion sensors when the page is hidden. Say so, then resume. */
document.addEventListener("visibilitychange", () => {
  if (!counting) return;
  if (document.hidden) {
    walking = false; streak = 0; prevGap = 0; inPeak = false; lastSample = 0; baseline = null;
    setStatus("Paused: steps aren't counted while the screen is off or the app is hidden.");
  } else {
    keepScreenOn();
    setStatus("Listening… start walking.");
  }
});

autoBtn.addEventListener("click", () => (counting ? stopCounting() : startCounting()));
