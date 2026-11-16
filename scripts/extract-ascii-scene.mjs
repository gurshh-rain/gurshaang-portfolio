import { readFileSync, writeFileSync } from "node:fs";

// Preserve the supplied HTML; export only its data, without executing its scripts.
const root = new URL("../", import.meta.url);
const html = readFileSync(new URL("ascii-scene.html", root), "utf8");
const start = html.indexOf("groups: [") + "groups: ".length;
const end = html.indexOf("\n]\n};", start) + 2;
if (start < "groups: ".length || end < start) {
  throw new Error("Could not find the exported ASCII character groups");
}
const groups = JSON.parse(html.slice(start, end));
const data = groups.map(({ char, instances }) => ({
  char,
  // Compact tuples reduce the exported payload without changing positions/colors.
  instances: instances.map(({ x, y, z, color }) => [x, y, z, color]),
}));
writeFileSync(new URL("public/ascii/scene.json", root), JSON.stringify(data));
console.log(`Exported ${groups.length} glyph groups and ${groups.reduce((n, g) => n + g.instances.length, 0)} characters.`);

// Scene two includes a pale backdrop and small corner marks. Isolate the
// central blue artwork, keeping its coverage as a transparent animation mask.
const backgroundHtml = readFileSync(new URL("ascii-scene-2.html", root), "utf8");
const backgroundStart = backgroundHtml.indexOf("groups: [") + "groups: ".length;
const backgroundEnd = backgroundHtml.indexOf("\n]\n};", backgroundStart) + 2;
if (backgroundStart < "groups: ".length || backgroundEnd < backgroundStart)
  throw new Error("Could not find scene two's character groups");
const backgroundGroups = JSON.parse(backgroundHtml.slice(backgroundStart, backgroundEnd));
const foreground = [];
for (const group of backgroundGroups) {
  for (const { x, y, color } of group.instances) {
    // The export's corner marks occupy the outermost seven rows.
    if (y > 35 || y < -32 || !group.char.trim()) continue;
    const rgb = Number.parseInt(color.slice(1), 16);
    const r = rgb >> 16, g = (rgb >> 8) & 255, b = rgb & 255;
    if (b - r <= 12 || b < g - 10) continue;
    const coverage = Math.min(255, Math.round((242 - r) / 120 * 255));
    if (coverage < 20) continue;
    foreground.push([Math.round(x / 0.6), -y, coverage]);
  }
}
if (!foreground.length) throw new Error("No blue artwork found in scene two");
const minX = Math.min(...foreground.map(([x]) => x));
const maxX = Math.max(...foreground.map(([x]) => x));
const minY = Math.min(...foreground.map(([, y]) => y));
const maxY = Math.max(...foreground.map(([, y]) => y));
const background = {
  width: maxX - minX + 1,
  height: maxY - minY + 1,
  characterAspect: 0.6,
  pixels: foreground.map(([x, y, coverage]) => [x - minX, y - minY, coverage]),
};
writeFileSync(new URL("public/ascii/background.json", root), JSON.stringify(background));
console.log(`Exported ${foreground.length} blue text samples from scene two; removed the pale backdrop and corner marks.`);
