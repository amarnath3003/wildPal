// Map + navigation. Google Maps renders cached tiles offline best-effort; the
// compass bearing card below it is the guaranteed-offline navigator — when
// tiles are blank in airplane mode, the bearing card carries the demo.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useAppState, appStore } from '../state/appStore';
import { useEnvironment } from '../hooks/useEnvironment';
import { bearingDeg, compassPoint, distanceM, formatDistance } from '../utils/geo';
import { Body, Card, Label } from '../components/ui';
import { theme } from '../theme';

export function MapScreen() {
  const env = useEnvironment(2000);
  const app = useAppState();
  const here = env?.gps ?? null;
  const target = app.waypoints.find(w => w.id === app.navigationTargetId) ?? null;

  const distance = here && target ? distanceM(here.lat, here.lon, target.lat, target.lon) : null;
  const bearing = here && target ? bearingDeg(here.lat, here.lon, target.lat, target.lon) : null;
  const heading = env?.headingDeg ?? null;
  // Relative turn: which way to rotate from current heading to face target.
  const relative =
    bearing != null && heading != null ? ((bearing - heading + 540) % 360) - 180 : null;

  return (
    <View style={styles.root}>
      <MapView
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        showsUserLocation
        initialRegion={{
          latitude: here?.lat ?? 20,
          longitude: here?.lon ?? 0,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        {app.waypoints.map(wp => (
          <Marker
            key={wp.id}
            coordinate={{ latitude: wp.lat, longitude: wp.lon }}
            title={wp.name}
            pinColor={wp.id === app.navigationTargetId ? 'green' : 'orange'}
            onCalloutPress={() => appStore.setNavigationTarget(wp.id)}
          />
        ))}
        {here && target && (
          <Polyline
            coordinates={[
              { latitude: here.lat, longitude: here.lon },
              { latitude: target.lat, longitude: target.lon },
            ]}
            strokeColor={theme.colors.accent}
            strokeWidth={3}
            lineDashPattern={[10, 6]}
          />
        )}
      </MapView>

      {/* Guaranteed-offline bearing card */}
      <Card style={styles.bearingCard}>
        {target ? (
          <>
            <Label>→ {target.name}</Label>
            <View style={styles.bearingRow}>
              <Text style={styles.bearingArrow}>
                {relative == null ? '◦' : relative > 20 ? '↷' : relative < -20 ? '↶' : '↑'}
              </Text>
              <View>
                <Body>
                  {distance != null ? formatDistance(distance) : '…'}
                  {bearing != null
                    ? ` · bearing ${Math.round(bearing)}° ${compassPoint(bearing)}`
                    : ''}
                </Body>
                <Body style={{ color: theme.colors.textDim }}>
                  {relative == null
                    ? 'waiting for compass…'
                    : Math.abs(relative) <= 20
                      ? 'dead ahead — keep going'
                      : `turn ${Math.abs(Math.round(relative))}° ${relative > 0 ? 'right' : 'left'}`}
                </Body>
              </View>
            </View>
          </>
        ) : (
          <>
            <Label>Bearing navigator</Label>
            <Body style={{ color: theme.colors.textDim }}>
              No target. Tap a waypoint callout, or ask WildPal to “navigate to …”.
            </Body>
          </>
        )}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  map: { flex: 1 },
  bearingCard: {
    position: 'absolute',
    left: theme.spacing(3),
    right: theme.spacing(3),
    bottom: theme.spacing(3),
    marginBottom: 0,
  },
  bearingRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing(3) },
  bearingArrow: { color: theme.colors.accent, fontSize: 40, width: 48, textAlign: 'center' },
});
