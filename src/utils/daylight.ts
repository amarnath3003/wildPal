// Sunrise/sunset via the NOAA solar-position approximation — the offline
// "how much daylight is left" signal. Accurate to a couple of minutes, which
// is plenty for "get shelter up before dark".

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

/** Julian day from a JS Date (UTC). */
function julianDay(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

interface SunTimes {
  sunrise: Date;
  sunset: Date;
}

/**
 * NOAA-style computation: solar mean anomaly → equation of center → ecliptic
 * longitude → declination + equation of time → hour angle at -0.833°
 * (refraction + solar radius) → local transit ± half day-arc.
 * Returns null in polar day/night (no sunrise/sunset).
 */
export function sunTimes(date: Date, lat: number, lon: number): SunTimes | null {
  const J2000 = 2451545.0;
  const jd = julianDay(date);
  const n = Math.round(jd - J2000 - 0.0009 + lon / 360);

  const jStar = J2000 + 0.0009 - lon / 360 + n; // mean solar noon
  const M = (357.5291 + 0.98560028 * (jStar - J2000)) % 360; // mean anomaly
  const C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD);
  const lambda = (M + C + 180 + 102.9372) % 360; // ecliptic longitude
  const jTransit =
    jStar + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * lambda * RAD);

  const sinDecl = Math.sin(lambda * RAD) * Math.sin(23.4397 * RAD);
  const decl = Math.asin(sinDecl) * DEG;

  const cosH =
    (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(decl * RAD)) /
    (Math.cos(lat * RAD) * Math.cos(decl * RAD));
  if (cosH < -1 || cosH > 1) return null; // polar day or night

  const H = Math.acos(cosH) * DEG; // half day-arc in degrees
  const jSet = jTransit + H / 360;
  const jRise = jTransit - H / 360;

  const toDate = (j: number) => new Date((j - 2440587.5) * 86400000);
  return { sunrise: toDate(jRise), sunset: toDate(jSet) };
}

export interface DaylightInfo {
  sunriseIso: string;
  sunsetIso: string;
  minutesToSunset: number;
}

export function daylightInfo(now: Date, lat: number, lon: number): DaylightInfo | null {
  const times = sunTimes(now, lat, lon);
  if (!times) return null;
  return {
    sunriseIso: times.sunrise.toISOString(),
    sunsetIso: times.sunset.toISOString(),
    minutesToSunset: (times.sunset.getTime() - now.getTime()) / 60000,
  };
}
