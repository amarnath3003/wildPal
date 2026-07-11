// Always-visible sensor strip for the tactical shell.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { EnvironmentSnapshot } from '../agent/types';
import { theme } from '../theme';

function Item(props: { label: string; value: string; alert?: boolean }) {
  return (
    <View style={styles.item}>
      <Text style={styles.itemLabel}>{props.label}</Text>
      <Text style={[styles.itemValue, props.alert && { color: theme.colors.red }]}>
        {props.value}
      </Text>
    </View>
  );
}

export function TelemetryStrip(props: { env: EnvironmentSnapshot | null }) {
  const { env } = props;
  const gps = env?.gps ? `${env.gps.lat.toFixed(3)},${env.gps.lon.toFixed(3)}` : '—';
  const heading = env?.headingDeg != null ? `${Math.round(env.headingDeg)}°` : '—';
  const pressure =
    env?.pressureHpa != null ? `${env.pressureHpa.toFixed(0)} ${trendArrow(env.pressureTrend)}` : 'n/a';
  const battery = env?.batteryPct != null ? `${Math.round(env.batteryPct)}%` : '—';
  const daylight =
    env?.daylight && env.daylight.minutesToSunset > 0
      ? `${Math.floor(env.daylight.minutesToSunset / 60)}h${Math.round(env.daylight.minutesToSunset % 60)}m`
      : env?.daylight
        ? 'dark'
        : '—';
  return (
    <View style={styles.strip}>
      <Item label="GPS" value={gps} />
      <Item label="HDG" value={heading} />
      <Item label="hPa" value={pressure} alert={env?.pressureTrend === 'falling'} />
      <Item label="BAT" value={battery} alert={(env?.batteryPct ?? 100) < 20} />
      <Item label="SUN" value={daylight} />
      <Item label="NET" value={env?.online ? 'LIVE' : 'LOCAL'} alert={false} />
    </View>
  );
}

function trendArrow(trend: EnvironmentSnapshot['pressureTrend']): string {
  switch (trend) {
    case 'rising':
      return '↑';
    case 'falling':
      return '↓';
    case 'steady':
      return '→';
    default:
      return '';
  }
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.bg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderSoft,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
  },
  item: {
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  itemLabel: {
    color: theme.colors.textMute,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  itemValue: {
    color: theme.colors.text,
    fontFamily: theme.font.mono,
    fontSize: theme.font.size.xs,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
});
