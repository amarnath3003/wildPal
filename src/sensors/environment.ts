// Imperative sensor service — the agent's senses. A module singleton (not a
// hook) so tools can read the environment outside React. Screens subscribe
// via hooks/useEnvironment.
//
// Missing hardware is a feature, not an error: get_environment reports
// "unavailable" gracefully (e.g. OnePlus 5T has no barometer) and the agent
// plans around it.
import * as Battery from 'expo-battery';
import * as Location from 'expo-location';
import * as Network from 'expo-network';
import { Barometer } from 'expo-sensors';
import type { EnvironmentSnapshot } from '../agent/types';
import { daylightInfo } from '../utils/daylight';

type Subscription = { remove: () => void };

const PRESSURE_WINDOW_MS = 30 * 60 * 1000;
const PRESSURE_TREND_HPA = 0.6; // |Δ| below this over the window = steady

class EnvironmentService {
  private started = false;
  private subs: Subscription[] = [];
  private listeners = new Set<() => void>();

  private location: Location.LocationObject | null = null;
  private headingDeg: number | null = null;
  private pressureLog: Array<{ at: number; hPa: number }> = [];
  private batteryPct: number | null = null;
  private charging: boolean | null = null;
  private online = false;

  async start(): Promise<void> {
    if (this.started) return;
    this.started = true;

    // Location + heading (needs foreground permission).
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        this.subs.push(
          await Location.watchPositionAsync(
            { accuracy: Location.Accuracy.Balanced, timeInterval: 5000, distanceInterval: 5 },
            loc => {
              this.location = loc;
              this.emit();
            }
          )
        );
        this.subs.push(
          await Location.watchHeadingAsync(heading => {
            const value = heading.trueHeading >= 0 ? heading.trueHeading : heading.magHeading;
            this.headingDeg = value;
            this.emit();
          })
        );
      }
    } catch {}

    // Barometer — may not exist on older phones.
    try {
      if (await Barometer.isAvailableAsync()) {
        Barometer.setUpdateInterval(60_000);
        this.subs.push(
          Barometer.addListener(({ pressure }) => {
            const now = Date.now();
            this.pressureLog.push({ at: now, hPa: pressure });
            this.pressureLog = this.pressureLog.filter(p => now - p.at <= PRESSURE_WINDOW_MS);
            this.emit();
          })
        );
      }
    } catch {}

    // Battery.
    try {
      this.batteryPct = (await Battery.getBatteryLevelAsync()) * 100;
      const state = await Battery.getBatteryStateAsync();
      this.charging =
        state === Battery.BatteryState.CHARGING || state === Battery.BatteryState.FULL;
      this.subs.push(
        Battery.addBatteryLevelListener(({ batteryLevel }) => {
          this.batteryPct = batteryLevel * 100;
          this.emit();
        })
      );
      this.subs.push(
        Battery.addBatteryStateListener(({ batteryState }) => {
          this.charging =
            batteryState === Battery.BatteryState.CHARGING ||
            batteryState === Battery.BatteryState.FULL;
          this.emit();
        })
      );
    } catch {}

    // Network reachability — the brain-selection signal.
    try {
      await this.refreshNetwork();
      this.subs.push(
        Network.addNetworkStateListener(state => {
          this.online = !!state.isConnected && state.isInternetReachable !== false;
          this.emit();
        })
      );
    } catch {}
  }

  stop(): void {
    for (const sub of this.subs) {
      try {
        sub.remove();
      } catch {}
    }
    this.subs = [];
    this.started = false;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  get isOnline(): boolean {
    return this.online;
  }

  async refreshNetwork(): Promise<boolean> {
    try {
      const state = await Network.getNetworkStateAsync();
      this.online = !!state.isConnected && state.isInternetReachable !== false;
    } catch {
      this.online = false;
    }
    this.emit();
    return this.online;
  }

  private pressureTrend(): EnvironmentSnapshot['pressureTrend'] {
    if (this.pressureLog.length < 3) return 'unknown';
    const first = this.pressureLog[0];
    const last = this.pressureLog[this.pressureLog.length - 1];
    const delta = last.hPa - first.hPa;
    if (Math.abs(delta) < PRESSURE_TREND_HPA) return 'steady';
    return delta > 0 ? 'rising' : 'falling';
  }

  /** Assemble the snapshot; one-shot GPS fix if the watcher has none yet. */
  async snapshot(): Promise<EnvironmentSnapshot> {
    if (!this.location) {
      try {
        this.location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
      } catch {}
    }
    const loc = this.location;
    const latest = this.pressureLog[this.pressureLog.length - 1];
    return {
      at: Date.now(),
      gps: loc
        ? {
            lat: loc.coords.latitude,
            lon: loc.coords.longitude,
            accuracyM: loc.coords.accuracy,
            altitudeM: loc.coords.altitude,
            speedMps: loc.coords.speed,
          }
        : null,
      headingDeg: this.headingDeg,
      pressureHpa: latest?.hPa ?? null,
      pressureTrend: this.pressureTrend(),
      batteryPct: this.batteryPct,
      charging: this.charging,
      online: this.online,
      daylight: loc
        ? daylightInfo(new Date(), loc.coords.latitude, loc.coords.longitude)
        : null,
    };
  }

  /** Last known position without awaiting a fix (for UI). */
  get lastPosition(): { lat: number; lon: number } | null {
    const loc = this.location;
    return loc ? { lat: loc.coords.latitude, lon: loc.coords.longitude } : null;
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }
}

export const environment = new EnvironmentService();
