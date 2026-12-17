// Generates the Android launcher icons and splash screens from the app's own
// logo mark (src/components/Logo.tsx): the gold arch and circle on deep navy.
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdirSync } from "node:fs";

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const repo = join(root, "..");
const sharp = require(join(repo, "node_modules", "sharp"));
const res = join(root, "android", "app", "src", "main", "res");

const NAVY = "#0F1535";
const NAVY_2 = "#1A2250";

// The mark alone, on a transparent background.
function mark({ gold = "#E8C98F" } = {}) {
  return `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F5E1BC"/>
        <stop offset="55%" stop-color="${gold}"/>
        <stop offset="100%" stop-color="#D9B87A"/>
      </linearGradient>
    </defs>
    <path d="M28 76V48C28 35 40 28 48 16C56 28 68 35 68 48V76Z"
      fill="none" stroke="url(#g)" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="48" cy="56" r="11" fill="url(#g)"/>
    <circle cx="52.5" cy="52.5" r="9.5" fill="${NAVY_2}"/>
    <circle cx="48" cy="86" r="1.6" fill="#E8C98F" opacity="0.8"/>
  </svg>`;
}

// Full square icon: rounded navy tile with the gold mark.
function appIcon(size) {
  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 96 96">
    <defs>
      <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#242D66"/>
        <stop offset="100%" stop-color="#141B45"/>
      </linearGradient>
    </defs>
    <rect width="96" height="96" fill="${NAVY}"/>
    <rect x="2" y="2" width="92" height="92" rx="24" fill="url(#glass)"/>
    <g transform="translate(10 10) scale(0.79)">
      <path d="M28 76V48C28 35 40 28 48 16C56 28 68 35 68 48V76Z"
        fill="none" stroke="#E8C98F" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="48" cy="56" r="11" fill="#E8C98F"/>
      <circle cx="52.5" cy="52.5" r="9.5" fill="#1A2250"/>
      <circle cx="48" cy="86" r="1.6" fill="#E8C98F" opacity="0.8"/>
    </g>
  </svg>`;
}

function roundIcon(size) {
  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 96 96">
    <defs>
      <clipPath id="c"><circle cx="48" cy="48" r="48"/></clipPath>
    </defs>
    <g clip-path="url(#c)">
      <rect width="96" height="96" fill="url(#none)"/>
      <rect width="96" height="96" fill="#1A2250"/>
      <g transform="translate(12 12) scale(0.75)">
        <path d="M28 76V48C28 35 40 28 48 16C56 28 68 35 68 48V76Z"
          fill="none" stroke="#E8C98F" stroke-width="4.6" stroke-linejoin="round" stroke-linecap="round"/>
        <circle cx="48" cy="56" r="11" fill="#E8C98F"/>
        <circle cx="52.5" cy="52.5" r="9.5" fill="#1A2250"/>
      </g>
    </g>
  </svg>`;
}

// Adaptive icon foreground: 108dp canvas, logo inside the 66dp safe zone.
function adaptiveForeground(size) {
  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 108 108">
    <g transform="translate(21 21) scale(0.6875)">
      <path d="M28 76V48C28 35 40 28 48 16C56 28 68 35 68 48V76Z"
        fill="none" stroke="#E8C98F" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="48" cy="56" r="11" fill="#E8C98F"/>
      <circle cx="52.5" cy="52.5" r="9.5" fill="#0F1535"/>
      <circle cx="48" cy="86" r="1.6" fill="#E8C98F" opacity="0.8"/>
    </g>
  </svg>`;
}

function splash(width, height) {
  const short = Math.min(width, height);
  const markSize = Math.round(short * 0.34);
  const ring = Math.round(markSize * 1.28);
  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <radialGradient id="bg" cx="50%" cy="42%" r="75%">
        <stop offset="0%" stop-color="#1B2458"/>
        <stop offset="60%" stop-color="#111942"/>
        <stop offset="100%" stop-color="#0B102C"/>
      </radialGradient>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F5E1BC"/>
        <stop offset="55%" stop-color="#E8C98F"/>
        <stop offset="100%" stop-color="#D9B87A"/>
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#bg)"/>
    <circle cx="${width / 2}" cy="${height * 0.44}" r="${ring}" fill="none" stroke="#E8C98F" stroke-opacity="0.22" stroke-width="${Math.max(2, short * 0.004)}"/>
    <g transform="translate(${width / 2 - markSize / 2} ${height * 0.44 - markSize / 2}) scale(${markSize / 96})">
      <path d="M28 76V48C28 35 40 28 48 16C56 28 68 35 68 48V76Z"
        fill="none" stroke="url(#g)" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="48" cy="56" r="11" fill="url(#g)"/>
      <circle cx="52.5" cy="52.5" r="9.5" fill="#141B45"/>
      <circle cx="48" cy="86" r="1.6" fill="#E8C98F" opacity="0.8"/>
    </g>
  </svg>`;
}

async function writeSvg(file, svg, width, height) {
  mkdirSync(dirname(file), { recursive: true });
  await sharp(Buffer.from(svg)).resize(width, height).png({ compressionLevel: 9 }).toFile(file);
}

const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

for (const [density, scale] of Object.entries(densities)) {
  const legacy = Math.round(48 * scale);
  const adaptive = Math.round(108 * scale);
  await writeSvg(join(res, `mipmap-${density}`, "ic_launcher.png"), appIcon(legacy), legacy, legacy);
  await writeSvg(join(res, `mipmap-${density}`, "ic_launcher_round.png"), roundIcon(legacy), legacy, legacy);
  await writeSvg(join(res, `mipmap-${density}`, "ic_launcher_foreground.png"), adaptiveForeground(adaptive), adaptive, adaptive);
  console.log("icons", density);
}

const splashSizes = {
  "drawable": [480, 320],
  "drawable-port-mdpi": [320, 480],
  "drawable-port-hdpi": [480, 800],
  "drawable-port-xhdpi": [720, 1280],
  "drawable-port-xxhdpi": [960, 1600],
  "drawable-port-xxxhdpi": [1280, 1920],
  "drawable-land-mdpi": [480, 320],
  "drawable-land-hdpi": [800, 480],
  "drawable-land-xhdpi": [1280, 720],
  "drawable-land-xxhdpi": [1600, 960],
  "drawable-land-xxxhdpi": [1920, 1280],
};
for (const [folder, [w, h]] of Object.entries(splashSizes)) {
  await writeSvg(join(res, folder, "splash.png"), splash(w, h), w, h);
}
console.log("splash screens written");
