/* =====================================================================
   NativeSteps.js – ONLY used inside the Android / iPhone app
   ---------------------------------------------------------------------
   Phones count your steps all day with a built-in step counter, even with
   the screen off and every app closed. The app can't count in the
   background itself, so instead it READS that total from the phone:
     Android -> Health Connect      iPhone -> Apple Health (HealthKit)
   It syncs when you open the app, when you come back to it, and every
   minute while it's open. On a normal website this file does nothing.

   How double-counting is avoided: for every day we remember how many
   steps the phone reported last time (data.healthSeen). Each sync only
   adds the NEW steps. Steps you typed in by hand are kept.
   ===================================================================== */
(function () {
  const isApp = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === "function"
                   && window.Capacitor.isNativePlatform());
  if (!isApp) return;                              // normal website: stop here

  const MAX_DAYS_BACK = 7;                         // catch up at most a week of missed days
  const $n = (id) => document.getElementById(id);

  // Replace the motion-sensor button with a Sync button
  const oldBtn = $n("auto-btn");
  const btn = oldBtn.cloneNode(true);              // the clone has no old click handler
  oldBtn.replaceWith(btn);
  const status = $n("auto-status");
  btn.textContent = "🔄 Sync steps from phone";
  status.textContent = "Reads your phone's built-in step counter, which keeps counting with the screen off.";

  let busy = false;

  async function syncSteps() {
    if (busy || $n("app").hidden) return;          // not logged in yet
    busy = true;
    try {
      const Health = window.Capacitor.Plugins.Health;
      const avail = await Health.isAvailable();
      if (!avail.available) {
        status.textContent = "Health data isn't available: " + (avail.reason || "not supported on this phone.");
        return;
      }
      await Health.requestAuthorization({ read: ["steps"], write: [] });

      // Work out which days to read: from the last sync day (or today) up to now
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      let start = todayStart;
      if (data.lastSync) {
        const [y, m, d] = data.lastSync.split("-").map(Number);
        start = new Date(y, m - 1, d);
      }
      const oldest = new Date(todayStart);
      oldest.setDate(oldest.getDate() - (MAX_DAYS_BACK - 1));
      if (start < oldest) start = oldest;

      const result = await Health.queryAggregated({
        dataType: "steps",
        startDate: start.toISOString(),
        endDate: now.toISOString(),
        bucket: "day",
        aggregation: "sum",
      });

      data.healthSeen = data.healthSeen || {};
      let added = 0;
      for (const s of result.samples || []) {
        const key = dateKey(new Date(s.startDate));          // the day this bucket belongs to
        const total = Math.round(s.value || 0);
        const seen = data.healthSeen[key] || 0;
        if (total > seen) {                                   // only the NEW steps
          data.days[key] = (data.days[key] || 0) + (total - seen);
          data.healthSeen[key] = total;
          added += total - seen;
        }
      }
      data.lastSync = todayKey();
      saveData();
      checkProgress();
      render();
      status.textContent = added > 0
        ? `Synced: added ${added.toLocaleString()} steps from your phone.`
        : "Synced: you're up to date.";
    } catch (e) {
      status.textContent = "Couldn't read steps: " + (e && e.message ? e.message : e);
    } finally {
      busy = false;
    }
  }

  btn.addEventListener("click", syncSteps);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) syncSteps(); });
  setInterval(syncSteps, 60000);

  // Sync right after someone logs in (Auth.js calls startApp)
  const originalStart = window.startApp;
  window.startApp = function (serverData) {
    originalStart(serverData);
    syncSteps();
  };
})();
