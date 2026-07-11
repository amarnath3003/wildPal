import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useEnvironment } from '../hooks/useEnvironment';
import { appStore, useAppState } from '../state/appStore';
import { bearingDeg, compassPoint, distanceM, formatDistance } from '../utils/geo';
import { Badge, Body, Button, Card, Label, Title } from '../components/ui';
import { theme } from '../theme';

export function MapScreen() {
  const env = useEnvironment(2000);
  const app = useAppState();
  const here = env?.gps ?? null;
  const target = app.waypoints.find(w => w.id === app.navigationTargetId) ?? null;

  const markPosition = () => {
    if (!here) return;
    const marks = app.waypoints.filter(w => w.name.startsWith('Marked position')).length;
    const name = marks === 0 ? 'Marked position' : `Marked position ${marks + 1}`;
    const wp = appStore.addWaypoint(name, here.lat, here.lon);
    appStore.setNavigationTarget(wp.id);
  };

  const distance = here && target ? distanceM(here.lat, here.lon, target.lat, target.lon) : null;
  const bearing = here && target ? bearingDeg(here.lat, here.lon, target.lat, target.lon) : null;
  const heading = env?.headingDeg ?? null;
  const relative =
    bearing != null && heading != null ? ((bearing - heading + 540) % 360) - 180 : null;

  const navHint =
    relative == null
      ? 'Awaiting compass heading.'
      : Math.abs(relative) <= 20
        ? 'Target is dead ahead. Hold course.'
        : `Turn ${Math.abs(Math.round(relative))} deg ${relative > 0 ? 'right' : 'left'}.`;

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
            pinColor={wp.id === app.navigationTargetId ? theme.colors.accentStrong : theme.colors.red}
            onCalloutPress={() => appStore.setNavigationTarget(wp.id)}
          />
        ))}
        {here && target ? (
          <Polyline
            coordinates={[
              { latitude: here.lat, longitude: here.lon },
              { latitude: target.lat, longitude: target.lon },
            ]}
            strokeColor={theme.colors.accent}
            strokeWidth={3}
            lineDashPattern={[10, 6]}
          />
        ) : null}
      </MapView>

      <View style={styles.topOverlay}>
        <Badge text={env?.online ? 'MAP CACHE ONLINE' : 'OFFLINE NAV'} color={env?.online ? theme.colors.blue : theme.colors.accentStrong} />
        {target ? <Badge text={`TARGET ${target.name.toUpperCase()}`} color={theme.colors.accent} /> : null}
      </View>

      <Card style={styles.bottomCard}>
        <Label>Bearing Navigator</Label>
        <Title style={styles.title}>{target ? target.name : 'No active waypoint'}</Title>
        {target ? (
          <>
            <View style={styles.bearingRow}>
              <Text style={styles.bearingArrow}>
                {relative == null ? 'o' : relative > 20 ? '>>' : relative < -20 ? '<<' : '^'}
              </Text>
              <View style={styles.flex1}>
                <Text style={styles.distanceText}>
                  {distance != null ? formatDistance(distance) : '---'}
                </Text>
                <Text style={styles.metaText}>
                  {bearing != null ? `Bearing ${Math.round(bearing)} deg ${compassPoint(bearing)}` : 'Bearing pending'}
                </Text>
              </View>
            </View>
            <Body style={styles.navHint}>{navHint}</Body>
          </>
        ) : (
          <Body style={styles.navHint}>
            No waypoint selected yet. Tap a waypoint below or ask WildPal to set navigation.
          </Body>
        )}

        <View style={styles.drawerHead}>
          <Button title="MARK MY POSITION" kind="ghost" onPress={markPosition} disabled={!here} style={styles.flex1} />
        </View>
        {app.waypoints.length > 0 ? (
          <Text style={styles.drawerHint}>Tap to navigate · long-press to delete</Text>
        ) : null}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.waypointRow}>
          {app.waypoints.length > 0 ? (
            app.waypoints.map(wp => {
              const active = wp.id === app.navigationTargetId;
              return (
                <Pressable
                  key={wp.id}
                  onPress={() => appStore.setNavigationTarget(wp.id)}
                  onLongPress={() => appStore.removeWaypoint(wp.id)}
                  style={({ pressed }) => [
                    styles.waypointCard,
                    { borderColor: active ? `${theme.colors.accent}55` : theme.colors.borderSoft },
                    active ? styles.waypointCardActive : null,
                    pressed ? { opacity: 0.7 } : null,
                  ]}
                >
                  <Text style={[styles.waypointName, active ? { color: theme.colors.accent } : null]}>
                    {wp.name}
                  </Text>
                  <Text style={styles.waypointMeta}>
                    {wp.lat.toFixed(3)}, {wp.lon.toFixed(3)}
                  </Text>
                </Pressable>
              );
            })
          ) : (
            <View style={styles.waypointCard}>
              <Text style={styles.waypointName}>No waypoints saved</Text>
              <Text style={styles.waypointMeta}>Mark your position or let the agent set markers.</Text>
            </View>
          )}
        </ScrollView>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  map: { flex: 1 },
  topOverlay: {
    position: 'absolute',
    top: theme.spacing(4),
    left: theme.spacing(4),
    right: theme.spacing(4),
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing(2),
  },
  bottomCard: {
    position: 'absolute',
    left: theme.spacing(4),
    right: theme.spacing(4),
    bottom: theme.spacing(4),
    marginBottom: 0,
    backgroundColor: 'rgba(19, 19, 19, 0.95)',
  },
  title: {
    fontSize: theme.font.size.xl,
    marginBottom: theme.spacing(3),
  },
  bearingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing(3),
  },
  bearingArrow: {
    color: theme.colors.accent,
    fontSize: 34,
    fontWeight: '900',
    width: 50,
    textAlign: 'center',
  },
  distanceText: {
    color: theme.colors.text,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  metaText: {
    color: theme.colors.textMute,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  navHint: {
    color: theme.colors.textDim,
    marginTop: theme.spacing(3),
  },
  drawerHead: {
    flexDirection: 'row',
    gap: theme.spacing(2),
    marginTop: theme.spacing(3),
  },
  drawerHint: {
    color: theme.colors.textMute,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: theme.spacing(2),
  },
  waypointRow: {
    gap: theme.spacing(2),
    marginTop: theme.spacing(2),
    paddingRight: theme.spacing(2),
  },
  waypointCard: {
    minWidth: 152,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    padding: theme.spacing(3),
  },
  waypointCardActive: {
    backgroundColor: theme.colors.surfaceHi,
  },
  waypointName: {
    color: theme.colors.text,
    fontWeight: '800',
    fontSize: theme.font.size.sm,
  },
  waypointMeta: {
    color: theme.colors.textMute,
    fontFamily: theme.font.mono,
    fontSize: 11,
    marginTop: theme.spacing(1),
  },
  flex1: { flex: 1 },
});
