/* PWA.js – makes the website installable ("Install app" bar) and usable offline. */
(function () {
  // 1. Register the service worker (needs https:// or localhost)
  const okHost = location.protocol === "https:" || ["localhost", "127.0.0.1"].includes(location.hostname);
  if ("serviceWorker" in navigator && okHost) navigator.serviceWorker.register("sw.js").catch(() => {});

  // 2. Install bar
  const bar = document.getElementById("install-bar");
  const btn = document.getElementById("install-btn");
  const help = document.getElementById("install-help");
  if (!bar || !btn) return;
  const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (standalone) return;                                   // already installed: no bar

  const ua = navigator.userAgent;
  const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isMobile = isIOS || /android|mobile/i.test(ua);
  const inAppBrowser = /FBAN|FBAV|Instagram|WhatsApp|Snapchat|TikTok|Line\//i.test(ua);
  let deferred = null;
  const dismissed = () => { try { return sessionStorage.getItem("install-dismissed"); } catch (e) { return false; } };
  const showBar = () => { if (!dismissed()) bar.hidden = false; };
  document.getElementById("install-close").addEventListener("click", () => {
    bar.hidden = true;
    try { sessionStorage.setItem("install-dismissed", "1"); } catch (e) {}
  });

  // Chrome / Edge / Samsung Internet: a real one-tap install prompt
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e;
    btn.textContent = "Install";
    showBar();
  });
  window.addEventListener("appinstalled", () => { bar.hidden = true; });

  // On phones, ALWAYS show the bar. If the browser gives no prompt, it shows the steps instead.
  if (isMobile) { btn.textContent = "Show me how"; showBar(); }

  btn.addEventListener("click", async () => {
    if (deferred) {
      deferred.prompt();
      await deferred.userChoice;
      deferred = null; bar.hidden = true;
      return;
    }
    help.textContent = isIOS
      ? 'Tap the Share button (square with an arrow), then "Add to Home Screen".'
      : 'Open your browser menu (⋮), then tap "Install app" or "Add to Home screen".';
    if (inAppBrowser) help.textContent += " You're inside another app, so open this link in Chrome or Safari first.";
    help.hidden = !help.hidden;
  });
})();
