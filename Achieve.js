/* =====================================================================
   THE ARCANE ASCENT – Achieve.js
   Sections:
     1. RANKS         <-- titles and the mana each needs
     2. ACHIEVEMENTS  <-- add your own feats here (most edits happen here)
     3. STATS         <-- add new numbers you want to measure
     4. Data, saving and helpers
     5. Drawing the screen
     6. Button actions
   How the data is stored (the "data" object):
     data.days    steps per day        { "2026-12-05": 6420 }   (steps are built in)
     data.habits  your rituals         [{ id, name, type, target, unit, days, mana }]
     data.logs    ritual progress      { "2026-12-05": { habitId: 3 } }
     data.quests  one-off milestones   [{ id, title, target, done }]
   ===================================================================== */


/* =====================================================================
   1. RANKS  (based on MANA)
   Mana comes from: steps (100 steps = 1 mana), finishing a ritual for a
   day (each ritual sets its own mana), and completing quests.
   ===================================================================== */
const QUEST_MANA = 50;
const RANKS = [
  { name: "Goblin",     at: 0 },
  { name: "Squire",     at: 50 },
  { name: "Apprentice", at: 200 },
  { name: "Conjurer",   at: 500 },
  { name: "Enchanter",  at: 1000 },
  { name: "Sorcerer",   at: 2000 },
  { name: "Warlock",    at: 3500 },
  { name: "Wizard",     at: 6000 },
  { name: "Archmage",   at: 10000 },
];
function getRankIndex(mana) {
  let index = 0;
  RANKS.forEach((r, i) => { if (mana >= r.at) index = i; });
  return index;
}


/* =====================================================================
   2. ACHIEVEMENTS
   Copy a block, give it a UNIQUE id (never rename later), write check().
   check(stats, data) must return true to unlock. stats comes from
   section 3. Feat for ONE ritual (use its name in lower case):
     check: (stats) => (stats.byName["drink water"] || {}).streak >= 14
   ===================================================================== */
const ACHIEVEMENTS = [
  { id: "first-spark", icon: "✨", name: "First Spark", desc: "Log your very first steps.",
    check: (s) => s.total > 0 },
  { id: "5k-day", icon: "🧪", name: "Potion Brewer", desc: "5,000 steps in one day.",
    check: (s) => s.bestDay >= 5000 },
  { id: "10k-day", icon: "🔮", name: "Crystal Gazer", desc: "10,000 steps in one day.",
    check: (s) => s.bestDay >= 10000 },
  { id: "goal-hit", icon: "🎯", name: "True Aim", desc: "Reach your daily steps goal.",
    check: (s) => s.goalDays >= 1 },
  { id: "streak-3", icon: "🕯️", name: "Candle Keeper", desc: "Log steps 3 days in a row.",
    check: (s) => s.streak >= 3 },
  { id: "streak-7", icon: "🌙", name: "Moon Cycle", desc: "Log steps 7 days in a row.",
    check: (s) => s.streak >= 7 },
  { id: "goal-streak-3", icon: "⚡", name: "Stormcaller", desc: "Hit your steps goal 3 days in a row.",
    check: (s) => s.goalStreak >= 3 },
  { id: "double-goal", icon: "🐉", name: "Dragon's Surge", desc: "Walk double your goal in one day.",
    check: (s, d) => s.bestDay >= d.goal * 2 },
  { id: "rank-apprentice", icon: "📜", name: "Robed at Last", desc: "Reach the rank of Apprentice.",
    check: (s) => s.rankIndex >= 2 },
  { id: "rank-archmage", icon: "👑", name: "Archmage Ascendant", desc: "Reach the rank of Archmage.",
    check: (s) => s.rankIndex >= RANKS.length - 1 },

  /* ---- Rituals and quests ---- */
  { id: "first-ritual", icon: "🕰️", name: "Ritualist", desc: "Create your first ritual.",
    check: (s) => s.habitCount >= 1 },
  { id: "checkins-10", icon: "✅", name: "Ten Seals", desc: "Finish rituals 10 times in total.",
    check: (s) => s.checkins >= 10 },
  { id: "checkins-100", icon: "🏛️", name: "Hundred Seals", desc: "Finish rituals 100 times in total.",
    check: (s) => s.checkins >= 100 },
  { id: "habit-streak-7", icon: "🔥", name: "Unbroken Week", desc: "Keep any ritual going 7 days in a row.",
    check: (s) => s.bestHabitStreak >= 7 },
  { id: "habit-streak-30", icon: "🗝️", name: "Month of Discipline", desc: "Keep any ritual going 30 days in a row.",
    check: (s) => s.bestHabitStreak >= 30 },
  { id: "perfect-day", icon: "🌟", name: "Perfect Day", desc: "Finish every ritual AND your steps goal in one day.",
    check: (s) => s.perfectDays >= 1 },
  { id: "first-quest", icon: "🗡️", name: "Questbound", desc: "Complete your first quest.",
    check: (s) => s.questsDone >= 1 },
  { id: "quests-5", icon: "🏰", name: "Hero of the Realm", desc: "Complete 5 quests.",
    check: (s) => s.questsDone >= 5 },

  /* ---- TEMPLATE: copy this block to make your own ----
  { id: "my-unique-id", icon: "⭐", name: "Badge name", desc: "How to earn it.",
    check: (stats, data) => stats.total >= 1000 },
  ---------------------------------------------------- */
];


/* =====================================================================
   3. STATS  (numbers that feats and the stat cards use)
   Need a new one? Add a line to the object calculateStats() returns.
   ===================================================================== */
function calculateStats(data) {
  const stepDays = Object.keys(data.days);
  const counts = stepDays.map((d) => data.days[d]);
  const total = counts.reduce((a, b) => a + b, 0);

  // per-ritual numbers
  const habits = {}, byName = {};
  let checkins = 0, habitMana = 0, bestHabitStreak = 0;
  data.habits.forEach((h) => {
    let done = 0;
    Object.keys(data.logs).forEach((k) => { if ((data.logs[k][h.id] || 0) >= h.target) done++; });
    const info = { done: done, streak: habitStreak(h) };
    habits[h.id] = byName[h.name.toLowerCase()] = info;
    checkins += done;
    habitMana += done * h.mana;
    bestHabitStreak = Math.max(bestHabitStreak, info.streak);
  });

  // a perfect day = steps goal hit + every ritual scheduled that day done
  let perfectDays = 0;
  if (data.habits.length) {
    const allDays = new Set(stepDays.concat(Object.keys(data.logs)));
    allDays.forEach((k) => {
      const weekday = parseKey(k).getDay();
      const planned = data.habits.filter((h) => h.days.includes(weekday));
      if ((data.days[k] || 0) >= data.goal && planned.every((h) => isDone(h, k))) perfectDays++;
    });
  }

  const questsDone = data.quests.filter((q) => q.done).length;
  const mana = Math.floor(total / 100) + habitMana + questsDone * QUEST_MANA;

  return {
    today: data.days[todayKey()] || 0,
    total: total,
    bestDay: counts.length ? Math.max(...counts) : 0,
    goalDays: counts.filter((c) => c >= data.goal).length,
    streak: countStreak(data, (steps) => steps > 0),
    goalStreak: countStreak(data, (steps) => steps >= data.goal),
    habitCount: data.habits.length,
    habits: habits,
    byName: byName,
    checkins: checkins,
    bestHabitStreak: bestHabitStreak,
    perfectDays: perfectDays,
    questsDone: questsDone,
    mana: mana,
    rankIndex: getRankIndex(mana),
  };
}

/* Cards on the Feats screen */
const STAT_CARDS = [
  { label: "Total mana",      value: (s) => s.mana.toLocaleString() },
  { label: "Total steps",     value: (s) => s.total.toLocaleString() },
  { label: "Ritual check-ins", value: (s) => s.checkins },
  { label: "Best ritual streak", value: (s) => s.bestHabitStreak },
  { label: "Perfect days",    value: (s) => s.perfectDays },
  { label: "Quests done",     value: (s) => s.questsDone },
];

/* consecutive days (ending today, or yesterday) where test(steps) is true */
function countStreak(data, test) {
  let streak = 0;
  const day = new Date();
  if (!test(data.days[dateKey(day)] || 0)) day.setDate(day.getDate() - 1);
  while (test(data.days[dateKey(day)] || 0)) { streak++; day.setDate(day.getDate() - 1); }
  return streak;
}

/* ritual streak: days it was scheduled AND done in a row. Unscheduled days are
   skipped, and today doesn't break the streak until the day is over. */
function habitStreak(h) {
  let streak = 0;
  const d = new Date();
  for (let i = 0; i < 400; i++) {
    if (h.days.includes(d.getDay())) {
      if (isDone(h, dateKey(d))) streak++;
      else if (i > 0) break;
    }
    d.setDate(d.getDate() - 1);
  }
  return streak;
}


/* =====================================================================
   4. DATA, SAVING AND HELPERS
   (the server/local saving itself lives in Auth.js)
   ===================================================================== */
function dateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function todayKey() { return dateKey(new Date()); }
function parseKey(key) { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d); }

function freshData() {
  return { goal: 10000, days: {}, unlocked: {}, lastRank: 0, healthSeen: {}, lastSync: "",
           habits: [], logs: {}, quests: [] };
}
function saveData() { pushData(data); }          // pushData lives in Auth.js
let data = freshData();

const uid = () => Math.random().toString(36).slice(2, 9);
const esc = (s) => String(s).replace(/[&<>"']/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (id) => document.getElementById(id);

const logValue = (key, id) => (data.logs[key] && data.logs[key][id]) || 0;
const isDone = (h, key) => logValue(key, h.id) >= h.target;
function setLog(key, id, value) {
  if (!data.logs[key]) data.logs[key] = {};
  data.logs[key][id] = Math.max(0, value);
}
const COLORS = ["#7FB5FF", "#B79CFF", "#FF9AC1", "#8FE3A0", "#FFC27A", "#8EE6E6"];


/* =====================================================================
   5. DRAWING THE SCREEN
   ===================================================================== */
function checkProgress() {
  const stats = calculateStats(data);
  const messages = [];
  if (stats.rankIndex > data.lastRank) {
    messages.push(`Rank up! You are now ${RANKS[stats.rankIndex].name}`);
    data.lastRank = stats.rankIndex;
  }
  ACHIEVEMENTS.forEach((a) => {
    if (!data.unlocked[a.id] && a.check(stats, data)) {
      data.unlocked[a.id] = todayKey();
      messages.push(`${a.icon} ${a.name} unlocked`);
    }
  });
  if (messages.length) { saveData(); showToast(messages.join("  •  ")); }
}

const CHECK_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 12 10 18 20 6"></polyline></svg>';

function render() {
  const stats = calculateStats(data);
  renderRank(stats);
  renderRituals();
  renderWeek();
  renderQuests();
  renderFeats(stats);
  renderRitualList();
}

function renderRank(stats) {
  const rank = RANKS[stats.rankIndex], next = RANKS[stats.rankIndex + 1];
  $("rank-name").textContent = rank.name;
  $("today-label").textContent = new Date().toLocaleDateString(undefined,
    { weekday: "long", month: "long", day: "numeric" });
  if (next) {
    $("rank-bar").style.width = ((stats.mana - rank.at) / (next.at - rank.at)) * 100 + "%";
    $("rank-sub").textContent = `${(next.at - stats.mana).toLocaleString()} more mana to become ${next.name}`;
  } else {
    $("rank-bar").style.width = "100%";
    $("rank-sub").textContent = "You have reached the summit of the arcane.";
  }
}

function renderRituals() {
  const key = todayKey(), weekday = new Date().getDay();
  const steps = data.days[key] || 0;
  const stepsDone = steps >= data.goal;
  const planned = data.habits.filter((h) => h.days.includes(weekday));
  const doneCount = planned.filter((h) => isDone(h, key)).length + (stepsDone ? 1 : 0);
  $("ritual-count").textContent = `${doneCount} of ${planned.length + 1} done`;
  $("goal-label").textContent = data.goal.toLocaleString();

  let html = `<div class="c ${stepsDone ? "done" : ""}"><div class="i" style="background:#6FE3D2">S</div>
    <div class="grow"><div>Steps <span class="m">· auto</span></div>
    <div class="m">${steps.toLocaleString()} / ${data.goal.toLocaleString()}</div>
    <div class="bar"><i style="width:${Math.min(100, steps / data.goal * 100)}%"></i></div></div></div>`;

  planned.forEach((h, n) => {
    const v = logValue(key, h.id), done = v >= h.target, streak = habitStreak(h);
    const sub = (h.type === "count" ? `${v} / ${h.target} ${esc(h.unit)} · ` : "") +
                (streak ? `${streak} day streak` : "no streak yet");
    const buttons = h.type === "tick"
      ? `<button class="b ${done ? "ok" : ""}" data-act="tick" data-id="${h.id}" aria-label="${done ? "Done, tap to undo" : "Mark " + esc(h.name) + " done"}">${done ? CHECK_SVG : ""}</button>`
      : `<button class="b" data-act="dec" data-id="${h.id}" aria-label="Remove one">&minus;</button>
         <button class="b ${done ? "ok" : ""}" data-act="inc" data-id="${h.id}" aria-label="Add one">+</button>`;
    html += `<div class="c ${done ? "done" : ""}"><div class="i" style="background:${COLORS[n % COLORS.length]}">${esc(h.name.charAt(0).toUpperCase())}</div>
      <div class="grow"><div>${esc(h.name)}</div><div class="m">${sub}</div></div>${buttons}</div>`;
  });
  if (!data.habits.length) html += `<p class="empty">No rituals yet. Add your first one below.</p>`;
  $("habit-list").innerHTML = html;
}

/* This week (Mon-Sun): gold = everything done, teal = some done */
function renderWeek() {
  const now = new Date(), monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  let html = "";
  "MTWTFSS".split("").forEach((letter, i) => {
    const d = new Date(monday); d.setDate(monday.getDate() + i);
    const k = dateKey(d);
    const planned = data.habits.filter((h) => h.days.includes(d.getDay()));
    const total = planned.length + 1;
    const done = planned.filter((h) => isDone(h, k)).length + ((data.days[k] || 0) >= data.goal ? 1 : 0);
    const cls = done === total ? "full" : done > 0 ? "part" : "";
    html += `<div><span class="m">${letter}</span><i class="${cls}" title="${done} of ${total}"></i></div>`;
  });
  $("week").innerHTML = `<div class="m">This week</div><div class="week">${html}</div>`;
  $("perfect-hint").textContent = data.habits.length
    ? "Finish every ritual and your steps goal for the Perfect Day feat." : "";
}

function renderQuests() {
  const open = data.quests.filter((q) => !q.done), done = data.quests.filter((q) => q.done);
  $("quest-summary").textContent = `${open.length} in progress · ${done.length} completed`;
  $("quest-open").innerHTML = open.map((q) => `<div class="c"><div class="grow"><div>${esc(q.title)}</div>
    <div class="m">${q.target ? "Target: " + esc(q.target) : "No target date"}</div></div>
    <button class="b" data-act="qdone" data-id="${q.id}" aria-label="Mark complete">${CHECK_SVG}</button>
    <button class="b" data-act="qdel" data-id="${q.id}" aria-label="Delete quest">&times;</button></div>`).join("")
    || `<p class="empty">No quests in progress.</p>`;
  $("quest-done").innerHTML = done.map((q) => `<div class="c"><div class="i" style="background:var(--gold);color:var(--gold-ink)">${CHECK_SVG}</div>
    <div class="grow"><div>${esc(q.title)}</div><div class="m">${esc(q.done)} · +${QUEST_MANA} mana</div></div>
    <button class="b" data-act="qundo" data-id="${q.id}" aria-label="Move back to in progress">&larr;</button></div>`).join("")
    || `<p class="empty">Nothing completed yet.</p>`;
}

function renderFeats(stats) {
  $("ladder").innerHTML = RANKS.map((r, i) =>
    `<li class="${i < stats.rankIndex ? "done" : i === stats.rankIndex ? "current" : ""}">${r.name}</li>`).join("");
  $("stats").innerHTML = STAT_CARDS.map((c) =>
    `<div class="stat"><b>${c.value(stats)}</b><span>${c.label}</span></div>`).join("");
  $("badges").innerHTML = ACHIEVEMENTS.map((a) => {
    const when = data.unlocked[a.id];
    return `<div class="badge ${when ? "unlocked" : ""}"><div class="icon">${a.icon}</div>
      <div><h3>${a.name}</h3><p>${when ? "Unlocked " + when : a.desc}</p></div></div>`;
  }).join("");
  $("ach-count").textContent = `${Object.keys(data.unlocked).length} of ${ACHIEVEMENTS.length}`;
}

function renderRitualList() {
  $("r-list").innerHTML = data.habits.map((h) => `<div class="c"><div class="grow"><div>${esc(h.name)}</div>
    <div class="m">${h.type === "tick" ? "Tick-off" : h.target + " " + esc(h.unit)} · ${h.mana} mana</div></div>
    <button class="b" data-act="hdel" data-id="${h.id}" aria-label="Delete ${esc(h.name)}">&times;</button></div>`).join("")
    || `<p class="empty">None yet.</p>`;
}

let toastTimer;
function showToast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 4000);
}

/* Screens: today, quests, feats, ritual (the new-ritual form) */
function showView(name) {
  document.querySelectorAll("[data-view]").forEach((s) => { s.hidden = s.dataset.view !== name; });
  const tab = name === "ritual" ? "today" : name;
  document.querySelectorAll("[data-nav]").forEach((b) => b.classList.toggle("on", b.dataset.nav === tab));
  window.scrollTo(0, 0);
}


/* =====================================================================
   6. BUTTON ACTIONS
   ===================================================================== */
/* Steps: also called by StepCounter.js while you walk */
function addSteps(amount) {
  if (!Number.isFinite(amount) || amount <= 0) { showToast("Enter a number of steps above 0."); return; }
  const key = todayKey();
  data.days[key] = (data.days[key] || 0) + Math.round(amount);
  saveData(); checkProgress(); render();
}
$("add-btn").addEventListener("click", () => { addSteps(Number($("step-input").value)); $("step-input").value = ""; });
$("step-input").addEventListener("keydown", (e) => { if (e.key === "Enter") $("add-btn").click(); });
document.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => addSteps(Number(b.dataset.add))));
$("goal-btn").addEventListener("click", () => {
  const goal = Math.round(Number($("goal-input").value));
  if (goal >= 100) { data.goal = goal; saveData(); checkProgress(); render(); $("goal-input").value = ""; }
  else showToast("Goal must be at least 100 steps.");
});

/* Ritual cards on the Today screen, and quest / ritual-list buttons */
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  const id = btn.dataset.id, key = todayKey();
  const habit = data.habits.find((h) => h.id === id);
  const quest = data.quests.find((q) => q.id === id);
  switch (btn.dataset.act) {
    case "tick": setLog(key, id, logValue(key, id) >= habit.target ? 0 : habit.target); break;
    case "inc":  setLog(key, id, logValue(key, id) + 1); break;
    case "dec":  setLog(key, id, logValue(key, id) - 1); break;
    case "qdone": quest.done = key; break;
    case "qundo": quest.done = ""; break;
    case "qdel":
      if (!confirm("Delete this quest?")) return;
      data.quests = data.quests.filter((q) => q.id !== id); break;
    case "hdel":
      if (!confirm(`Delete "${habit.name}" and its history?`)) return;
      data.habits = data.habits.filter((h) => h.id !== id);
      Object.keys(data.logs).forEach((k) => delete data.logs[k][id]); break;
  }
  saveData(); checkProgress(); render();
});

/* Quest Log: add */
function addQuest() {
  const title = $("quest-input").value.trim();
  if (!title) return;
  data.quests.push({ id: uid(), title: title, target: $("quest-date").value, done: "" });
  $("quest-input").value = ""; $("quest-date").value = "";
  saveData(); checkProgress(); render();
}
$("quest-add").addEventListener("click", addQuest);
$("quest-input").addEventListener("keydown", (e) => { if (e.key === "Enter") addQuest(); });

/* New ritual form */
let ritualType = "count";
let ritualDays = [1, 2, 3, 4, 5, 6, 0];                    // 0 = Sunday
const DAY_PILLS = [["M", 1], ["T", 2], ["W", 3], ["T", 4], ["F", 5], ["S", 6], ["S", 0]];

function drawRitualForm() {
  document.querySelectorAll("#r-type .pill").forEach((p) => p.classList.toggle("on", p.dataset.type === ritualType));
  $("r-days").innerHTML = DAY_PILLS.map(([l, n]) =>
    `<button type="button" class="pill ${ritualDays.includes(n) ? "on" : ""}" data-day="${n}" aria-label="Day ${l}">${l}</button>`).join("");
  document.querySelector("#r-target").closest(".row").hidden = ritualType === "tick";
}
document.querySelectorAll("#r-type .pill").forEach((p) =>
  p.addEventListener("click", () => { ritualType = p.dataset.type; drawRitualForm(); }));
$("r-days").addEventListener("click", (e) => {
  const p = e.target.closest("[data-day]"); if (!p) return;
  const n = Number(p.dataset.day);
  ritualDays = ritualDays.includes(n) ? ritualDays.filter((x) => x !== n) : ritualDays.concat(n);
  drawRitualForm();
});
$("new-ritual-btn").addEventListener("click", () => { $("r-error").textContent = ""; drawRitualForm(); showView("ritual"); });
$("r-cancel").addEventListener("click", () => showView("today"));
$("r-save").addEventListener("click", () => {
  const name = $("r-name").value.trim();
  const target = ritualType === "tick" ? 1 : Math.round(Number($("r-target").value));
  const mana = Math.round(Number($("r-mana").value));
  if (!name) return ($("r-error").textContent = "Give your ritual a name.");
  if (!(target >= 1)) return ($("r-error").textContent = "Daily target must be 1 or more.");
  if (!ritualDays.length) return ($("r-error").textContent = "Pick at least one day.");
  data.habits.push({ id: uid(), name: name, type: ritualType, target: target, unit: $("r-unit").value.trim(),
                     days: ritualDays.slice(), mana: Math.min(100, Math.max(0, mana || 0)) });
  $("r-name").value = ""; $("r-unit").value = "";
  saveData(); checkProgress(); render(); showView("today");
});

/* Bottom menu */
document.querySelectorAll("[data-nav]").forEach((b) => b.addEventListener("click", () => showView(b.dataset.nav)));

$("reset-btn").addEventListener("click", () => {
  if (confirm("Reset EVERYTHING (steps, rituals, quests, feats) and return to Goblin? This can't be undone.")) {
    data = freshData(); saveData(); render();
  }
});

/* Start-up: Auth.js calls this after someone logs in */
function startApp(serverData) {
  data = { ...freshData(), ...serverData };
  data.habits = Array.isArray(data.habits) ? data.habits : [];
  data.quests = Array.isArray(data.quests) ? data.quests : [];
  data.logs = data.logs || {};
  checkProgress();
  render();
  showView("today");
}
