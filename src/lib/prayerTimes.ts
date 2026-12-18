// Local (offline) prayer-time calculation. No network and no made-up values:
// every time comes from the sun position for the given coordinates and date.
// Method: University of Islamic Sciences, Karachi (Fajr 18°, Isha 18°,
// standard Asr, Maghrib at sunset), the same method the Home page already
// requested from the online API (method=1).

export type PrayerTimings = {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
};

const DEG = Math.PI / 180;

function dayOfYear(date: Date) {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.floor((date.getTime() - start.getTime()) / 86400000);
}

function sunPosition(date: Date) {
  // NOAA approximation. Good to about one minute for mid and low latitudes.
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear(date) - 1 + (12 - 12) / 24);
  const eqMinutes =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);
  return { eqMinutes, decl };
}

// Hour angle in hours for a sun altitude (degrees, negative below horizon).
function hourAngleHours(altDeg: number, latDeg: number, declRad: number) {
  const lat = latDeg * DEG;
  const cosH =
    (Math.sin(altDeg * DEG) - Math.sin(lat) * Math.sin(declRad)) /
    (Math.cos(lat) * Math.cos(declRad));
  if (!Number.isFinite(cosH) || cosH < -1 || cosH > 1) return null;
  return Math.acos(cosH) / DEG / 15;
}

function formatHours(h: number) {
  if (!Number.isFinite(h)) return "";
  const total = Math.round((((h % 24) + 24) % 24) * 60);
  const hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function calculatePrayerTimes(
  lat: number,
  lon: number,
  date: Date = new Date(),
): PrayerTimings | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90) return null;
  const { eqMinutes, decl } = sunPosition(date);
  // getTimezoneOffset is minutes behind UTC (Karachi = -300).
  const tzHours = -date.getTimezoneOffset() / 60;
  const dhuhr = 12 + tzHours - lon / 15 - eqMinutes / 60;

  const fajrH = hourAngleHours(-18, lat, decl);
  const sunriseH = hourAngleHours(-0.833, lat, decl);
  const ishaH = hourAngleHours(-18, lat, decl);

  // Asr (standard): shadow equals object height + noon shadow.
  const asrAlt =
    Math.atan(1 / (1 + Math.tan(Math.abs(lat * DEG - decl)))) / DEG;
  const asrH = hourAngleHours(asrAlt, lat, decl);

  if (fajrH === null || sunriseH === null || ishaH === null || asrH === null) return null;

  return {
    Fajr: formatHours(dhuhr - fajrH),
    Sunrise: formatHours(dhuhr - sunriseH),
    Dhuhr: formatHours(dhuhr),
    Asr: formatHours(dhuhr + asrH),
    Maghrib: formatHours(dhuhr + sunriseH),
    Isha: formatHours(dhuhr + ishaH),
  };
}
