/* =====================================================================
   Auth.js – sign up / log in / saving
   ---------------------------------------------------------------------
   TWO MODES, picked automatically when the page loads:
     SERVER mode: page is served by server.js -> real accounts on the server.
     LOCAL mode : page is on GitHub Pages / any plain web host -> accounts and
                  progress are saved on THIS phone/browser only.
   ---------------------------------------------------------------------
   The browser sends your name and password to the server. The server
   checks them and sends back a "token" (a signed pass). We keep the
   token and show it on every request. Your progress is saved on the
   server, so it follows you to any device.
   ===================================================================== */
const TOKEN_KEY = "arcane-token";
const NAME_RULE = /^[A-Za-z0-9][A-Za-z0-9_]{2,19}$/;   // keep same as server.js
const MIN_PASSWORD = 6;
const $$ = (id) => document.getElementById(id);

let token = null;
try { token = localStorage.getItem(TOKEN_KEY); } catch (e) {}

/* One helper for every request to the server. */
let LOCAL_MODE = false;

async function api(path, method, body) {
  if (LOCAL_MODE) return localApi(path, method, body);
  let res;
  try {
    res = await fetch(path, {
      method: method,
      keepalive: true,
      headers: { "Content-Type": "application/json",
                 ...(token ? { Authorization: "Bearer " + token } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new Error("Can't reach the server. Run: node server.js  then open http://localhost:3000");
  }
  // Read the reply. If it isn't JSON, the page is NOT being served by server.js.
  let json = null;
  try { json = JSON.parse(await res.text()); } catch (e) {}
  if (json === null) {
    const err = new Error("This page isn't connected to server.js. Close this tab, run  node server.js  in your folder, then open http://localhost:3000");
    err.status = res.status;
    throw err;
  }
  if (!res.ok) {
    const err = new Error(json.error || `Server problem (code ${res.status}).`);
    err.status = res.status;
    throw err;
  }
  return json;
}

/* ---- LOCAL mode: the same jobs the server does, kept in this browser ---- */
const LOCAL_USERS = "arcane-local-users";
const lsGet = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch (e) { return def; } };
const toHex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const fromHex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));

async function localHash(pw, saltHex) {
  if (!window.crypto || !crypto.subtle) throw new Error("This page must be opened over https:// to protect passwords.");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: fromHex(saltHex), iterations: 100000, hash: "SHA-256" }, key, 256);
  return toHex(new Uint8Array(bits));
}

async function localApi(path, method, body) {
  const bad = (msg, status) => { const e = new Error(msg); e.status = status || 400; throw e; };
  const users = lsGet(LOCAL_USERS, {});
  const save = () => localStorage.setItem(LOCAL_USERS, JSON.stringify(users));

  if (path === "api/signup" || path === "api/login") {
    const name = String(body.username || "").trim();
    const pw = String(body.password || "");
    const id = name.toLowerCase();
    const user = Object.hasOwn(users, id) ? users[id] : null;
    if (path === "api/signup") {
      if (!NAME_RULE.test(name)) bad("Name: 3–20 letters, numbers or _ (start with a letter or number).");
      if (pw.length < MIN_PASSWORD) bad(`Password needs ${MIN_PASSWORD}+ characters.`);
      if (user) bad("That wizard name is taken.", 409);
      const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
      users[id] = { display: name, salt: salt, hash: await localHash(pw, salt), data: {} };
      save();
      return { token: id, username: name };
    }
    // LOCAL mode only: be specific, because the usual problem is signing up on a different device or web address
    if (!user) bad("No account with that name on this device or web address. Accounts here are saved per device, so sign up on this one first.", 401);
    if ((await localHash(pw, user.salt)) !== user.hash) bad("That password doesn't match this account.", 401);
    return { token: id, username: user.display };
  }

  if (path === "api/data") {
    if (!token || !Object.hasOwn(users, token)) bad("Please log in again.", 401);
    if (method === "GET") return { username: users[token].display, data: users[token].data };
    users[token].data = body;
    save();
    return { ok: true };
  }
  bad("Not found", 404);
}

/* Ask for api/ping. Only server.js answers it, so no answer = LOCAL mode. */
async function detectMode() {
  try {
    const r = await fetch("api/ping", { cache: "no-store" });
    const j = await r.json();
    LOCAL_MODE = !(r.ok && j.ok);
  } catch (e) {
    LOCAL_MODE = true;
  }
  if (LOCAL_MODE) {
    const note = document.createElement("p");
    note.className = "auth-note";
    note.textContent = "Accounts on this page are saved on this device only.";
    document.querySelector(".auth-sub").after(note);
  }
}

/* ---- Saving progress (called by saveData() in Achieve.js) ---- */
let saveTimer = null, latest = null;
function sendNow() {
  clearTimeout(saveTimer); saveTimer = null;
  if (!latest) return;
  const d = latest; latest = null;
  api("api/data", "PUT", d).catch(() => {});
}
function pushData(d) {                    // saves at most once every 1.5s, even while walking
  latest = d;
  if (!saveTimer) saveTimer = setTimeout(sendNow, 1500);
}
document.addEventListener("visibilitychange", () => { if (document.hidden) sendNow(); });

/* ---- Screens ---- */
let mode = "login";

function setMode(newMode) {
  mode = newMode;
  const signup = mode === "signup";
  $$("tab-login").classList.toggle("active", !signup);
  $$("tab-signup").classList.toggle("active", signup);
  $$("confirm-box").hidden = !signup;
  $$("auth-pass2").required = signup;
  $$("auth-pass").autocomplete = signup ? "new-password" : "current-password";
  $$("auth-submit").textContent = signup ? "Create account" : "Log in";
  $$("auth-error").textContent = "";
}

function showAuth(message) {
  $$("app").hidden = true;
  $$("auth").hidden = false;
  $$("auth-form").reset();
  setMode("login");
  $$("auth-error").textContent = message || "";
}

async function enterApp() {
  const result = await api("api/data", "GET");       // load saved progress
  $$("auth").hidden = true;
  $$("app").hidden = false;
  $$("user-name").textContent = result.username;
  startApp(result.data || {});                        // defined in Achieve.js
}

function logOut() {
  sendNow();
  if (typeof stopCounting === "function" && counting) stopCounting();
  token = null;
  try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
  showAuth();
}

/* ---- Wiring ---- */
$$("tab-login").addEventListener("click", () => setMode("login"));
$$("tab-signup").addEventListener("click", () => setMode("signup"));
$$("logout-btn").addEventListener("click", logOut);

$$("auth-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $$("auth-user").value.trim();
  const pass = $$("auth-pass").value;
  try {
    if (mode === "signup") {
      if (!NAME_RULE.test(name)) throw new Error("Name: 3–20 letters, numbers or _ (start with a letter or number).");
      if (pass.length < MIN_PASSWORD) throw new Error(`Password needs ${MIN_PASSWORD}+ characters.`);
      if (pass !== $$("auth-pass2").value) throw new Error("Passwords don't match.");
    }
    const result = await api(mode === "signup" ? "api/signup" : "api/login",
                             "POST", { username: name, password: pass });
    token = result.token;
    try { localStorage.setItem(TOKEN_KEY, token); } catch (e) {}
    await enterApp();
  } catch (err) {
    $$("auth-error").textContent = err.message;
  }
});

/* Start-up: if we have a saved token, try to go straight in */
(async function () {
  await detectMode();
  if (!token) return showAuth();
  try { await enterApp(); }
  catch (err) { token = null; showAuth(err.status === 401 ? "" : err.message); }
})();


/* ---- Eye button: show / hide what you type in password boxes ----
   This adds an eye to every password box automatically, so the HTML
   doesn't need to change. */
const EYE_OPEN = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_SHUT = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.9 10.9 0 0 1 12 19C5 19 1 12 1 12a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A10.9 10.9 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.2 3.2M1 1l22 22"/></svg>';

document.querySelectorAll('.auth input[type="password"]').forEach((input) => {
  const wrap = document.createElement("div");
  wrap.className = "pw-wrap";
  input.parentNode.insertBefore(wrap, input);
  wrap.appendChild(input);

  const eye = document.createElement("button");
  eye.type = "button";                       // so it doesn't submit the form
  eye.className = "eye";
  eye.innerHTML = EYE_OPEN;
  eye.setAttribute("aria-label", "Show password");
  eye.addEventListener("click", () => {
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    eye.innerHTML = show ? EYE_SHUT : EYE_OPEN;
    eye.setAttribute("aria-label", show ? "Hide password" : "Show password");
  });
  wrap.appendChild(eye);
});
