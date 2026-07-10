// WildPal - offline-first wilderness AI companion.
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ledger } from './src/agent/ledger';
import { isDemoMode, setDemoMode } from './src/agent/service';
import { TelemetryStrip } from './src/components/TelemetryStrip';
import { useEnvironment } from './src/hooks/useEnvironment';
import { environment } from './src/sensors/environment';
import { appStore } from './src/state/appStore';
import { AssistantScreen } from './src/screens/AssistantScreen';
import { EmergencyScreen } from './src/screens/EmergencyScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LibraryScreen } from './src/screens/LibraryScreen';
import { MapScreen } from './src/screens/MapScreen';
import { theme } from './src/theme';

type Tab = 'home' | 'assistant' | 'map' | 'library' | 'sos';

const EDGE_TABS: Array<{ id: Exclude<Tab, 'assistant'>; label: string }> = [
  { id: 'home', label: 'HOME' },
  { id: 'map', label: 'MAP' },
  { id: 'library', label: 'FIELD' },
  { id: 'sos', label: 'SOS' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('assistant');
  const [booted, setBooted] = useState(false);
  const [demo, setDemo] = useState(false);
  const env = useEnvironment();

  const toggleDemo = () => {
    const next = !isDemoMode();
    setDemoMode(next);
    setDemo(next);
  };

  useEffect(() => {
    void (async () => {
      await Promise.all([appStore.load(), ledger.load(), environment.start()]);
      setBooted(true);
    })();
  }, []);

  const liveState = env?.online ? 'ONLINE' : 'OFFLINE';
  const batteryText = env?.batteryPct != null ? `${Math.round(env.batteryPct)}%` : 'PWR';

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <StatusBar style="light" />

        <View style={styles.topBar}>
          <View>
            <Text style={styles.brandKicker}>
              WILDERNESS AI SYSTEM{demo ? ' · DEMO MODE' : ''}
            </Text>
            <Text style={styles.brand}>WildPal</Text>
          </View>
          <View style={styles.topStatus}>
            <View
              style={[
                styles.statusChip,
                { borderColor: env?.online ? `${theme.colors.blue}55` : `${theme.colors.accentStrong}55` },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: env?.online ? theme.colors.blue : theme.colors.accentStrong },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: env?.online ? theme.colors.blue : theme.colors.accentStrong },
                ]}
              >
                {liveState}
              </Text>
            </View>
            <Text style={styles.powerText}>{batteryText}</Text>
          </View>
        </View>

        <TelemetryStrip env={env} />

        <View style={styles.content}>
          {!booted ? null : tab === 'home' ? (
            <HomeScreen />
          ) : tab === 'assistant' ? (
            <AssistantScreen />
          ) : tab === 'map' ? (
            <MapScreen />
          ) : tab === 'library' ? (
            <LibraryScreen />
          ) : (
            <EmergencyScreen />
          )}
        </View>

        <View style={styles.tabs}>
          <View style={styles.edgeTabs}>
            {EDGE_TABS.slice(0, 2).map(item => (
              <NavTab
                key={item.id}
                active={tab === item.id}
                danger={false}
                label={item.label}
                onPress={() => setTab(item.id)}
              />
            ))}
          </View>

          <Pressable
            onPress={() => setTab('assistant')}
            onLongPress={toggleDemo}
            delayLongPress={1200}
            style={({ pressed }) => [
              styles.centerTab,
              tab === 'assistant' ? styles.centerTabActive : null,
              demo ? styles.centerTabDemo : null,
              pressed ? { opacity: 0.9, transform: [{ scale: 0.98 }] } : null,
            ]}
          >
            <Text style={[styles.centerTabTitle, tab === 'assistant' ? styles.centerTabTitleActive : null]}>
              WP
            </Text>
            <Text style={[styles.centerTabLabel, tab === 'assistant' ? styles.centerTabLabelActive : null]}>
              {demo ? 'DEMO' : 'ASSIST'}
            </Text>
          </Pressable>

          <View style={styles.edgeTabs}>
            {EDGE_TABS.slice(2).map(item => (
              <NavTab
                key={item.id}
                active={tab === item.id}
                danger={item.id === 'sos'}
                label={item.label}
                onPress={() => setTab(item.id)}
              />
            ))}
          </View>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function NavTab(props: {
  label: string;
  active: boolean;
  danger: boolean;
  onPress: () => void;
}) {
  const color = props.danger
    ? theme.colors.red
    : props.active
      ? theme.colors.accent
      : theme.colors.textMute;

  return (
    <Pressable onPress={props.onPress} style={({ pressed }) => [styles.tab, pressed && { opacity: 0.75 }]}>
      <Text style={[styles.tabLabel, { color }]}>{props.label}</Text>
      <View
        style={[
          styles.tabDot,
          {
            backgroundColor: props.active ? color : 'transparent',
            borderColor: props.active ? color : theme.colors.borderSoft,
          },
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing(4),
    paddingTop: theme.spacing(2),
    paddingBottom: theme.spacing(3),
    backgroundColor: theme.colors.bg,
  },
  brandKicker: {
    color: theme.colors.textMute,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.6,
  },
  brand: {
    color: theme.colors.text,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.8,
    marginTop: 2,
  },
  topStatus: {
    alignItems: 'flex-end',
    gap: theme.spacing(1.5),
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing(1.5),
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing(2.5),
    paddingVertical: theme.spacing(1),
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: theme.radius.pill,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  powerText: {
    color: theme.colors.textDim,
    fontFamily: theme.font.mono,
    fontSize: theme.font.size.xs,
    fontVariant: ['tabular-nums'],
  },
  content: { flex: 1 },
  tabs: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.bg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderSoft,
    paddingHorizontal: theme.spacing(2),
    paddingTop: theme.spacing(2),
    paddingBottom: theme.spacing(2.5),
  },
  edgeTabs: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 58,
    gap: 4,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  tabDot: {
    width: 6,
    height: 6,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
  },
  centerTab: {
    width: 76,
    height: 76,
    borderRadius: theme.radius.pill,
    borderWidth: 4,
    borderColor: theme.colors.bg,
    backgroundColor: theme.colors.surfaceHi,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -32,
    shadowColor: '#000',
    shadowOpacity: 0.32,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  centerTabActive: {
    backgroundColor: theme.colors.accent,
  },
  centerTabDemo: {
    borderColor: theme.colors.amber,
  },
  centerTabTitle: {
    color: theme.colors.accent,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  centerTabTitleActive: {
    color: theme.colors.bgAlt,
  },
  centerTabLabel: {
    color: theme.colors.textDim,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  centerTabLabelActive: {
    color: theme.colors.bgAlt,
  },
});
