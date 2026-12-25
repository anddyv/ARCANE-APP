// Copies the website files into a "www" folder. The phone app is built from "www".
// Run with:  npm run web
const fs = require("fs");
const path = require("path");
const FILES = ["index.html", "Achieve.html", "Achieve.css", "Achieve.js", "StepCounter.js",
               "NativeSteps.js", "Auth.js", "privacypolicy.html"];
fs.rmSync("www", { recursive: true, force: true });
fs.mkdirSync("www");
for (const f of FILES) fs.copyFileSync(f, path.join("www", f));
console.log(`Copied ${FILES.length} files into www/`);
