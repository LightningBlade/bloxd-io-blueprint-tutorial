const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const app = read("app.js");
const main = read("desktop/main.js");
const html = read("index.html");
const pkg = JSON.parse(read("package.json"));

new vm.Script(app, { filename: "app.js" });
new vm.Script(main, { filename: "desktop/main.js" });

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
if (duplicates.length) {
  throw new Error("Duplicate HTML id(s): " + [...new Set(duplicates)].join(", "));
}

const declaredIds = new Set(ids);
const referencedIds = [...app.matchAll(/\$\("([^"]+)"\)/g)].map((match) => match[1]);
const missing = [...new Set(referencedIds.filter((id) => !declaredIds.has(id)))];
if (missing.length) {
  throw new Error("app.js references missing HTML id(s): " + missing.join(", "));
}

if (pkg.main !== "desktop/main.js" || !pkg.scripts?.start || !pkg.scripts?.test) {
  throw new Error("package.json is missing required desktop or test configuration.");
}
const publisher = pkg.build?.publish?.[0];
if (publisher?.owner !== "LightningBlade" || publisher?.repo !== "bloxd-io-blueprint-tutorial") {
  throw new Error("electron-builder GitHub publisher does not match this repository.");
}

console.log("Bloxd Blueprint smoke tests passed.");
console.log("JavaScript syntax: app.js and desktop/main.js");
console.log("HTML links: " + referencedIds.length + " DOM references checked");
console.log("Electron publisher: " + publisher.owner + "/" + publisher.repo);
