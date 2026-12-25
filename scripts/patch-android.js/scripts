// Run by the GitHub workflow after "cap add android".
// 1) Health Connect needs Android 8 (API 26) or newer.
// 2) Keep ONLY the "read steps" health permission (the plugin declares many we don't use).
const fs = require("fs");

const gradle = "android/variables.gradle";
let g = fs.readFileSync(gradle, "utf8");
g = g.replace(/minSdkVersion\s*=\s*\d+/, "minSdkVersion = 26");
fs.writeFileSync(gradle, g);

const types = ["STEPS", "DISTANCE", "ACTIVE_CALORIES_BURNED", "HEART_RATE", "WEIGHT", "SLEEP",
               "RESPIRATORY_RATE", "OXYGEN_SATURATION", "RESTING_HEART_RATE", "HEART_RATE_VARIABILITY"];
const remove = [];
for (const t of types)
  for (const p of ["READ", "WRITE"])
    if (!(t === "STEPS" && p === "READ"))
      remove.push(`    <uses-permission android:name="android.permission.health.${p}_${t}" tools:node="remove" />`);

const file = "android/app/src/main/AndroidManifest.xml";
let m = fs.readFileSync(file, "utf8");
if (!m.includes("xmlns:tools"))
  m = m.replace("<manifest ", '<manifest xmlns:tools="http://schemas.android.com/tools" ');
m = m.replace("</manifest>",
  '    <uses-permission android:name="android.permission.health.READ_STEPS" />\n' + remove.join("\n") + "\n</manifest>");
fs.writeFileSync(file, m);
console.log("Android project patched.");
