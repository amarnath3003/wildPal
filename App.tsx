// WildPal — offline-first wilderness AI companion.
// Custom tab shell (no nav library: fewer native deps, faster builds).
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ledger } from './src/agent/ledger';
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

const TABS: Array<{ id: Tab; label: string; icon: string }> = [
  { id: 'home', label: 'Home', icon: '⌂' },
  { id: 'assistant', label: 'WildPal', icon: '✦' },
  { id: 'map', label: 'Map', icon: '◎' },
  { id: 'library', label: 'Library', icon: '☰' },
  { id: 'sos', label: 'SOS', icon: '⚠' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('assistant');
  const [booted, setBooted] = useState(false);
  const env = useEnvironment();

  useEffect(() => {
    void (async () => {
      await Promise.all([appStore.load(), ledger.load(), environment.start()]);
      setBooted(true);
    })();
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <StatusBar style="light" />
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
          {TABS.map(item => (
            <Pressable key={item.id} style={styles.tab} onPress={() => setTab(item.id)}>
              <Text
                style={[
                  styles.tabIcon,
                  {
                    color:
                      item.id === 'sos'
                        ? theme.colors.red
                        : tab === item.id
                          ? theme.colors.accent
                          : theme.colors.textDim,
                  },
                ]}
              >
                {item.icon}
              </Text>
              <Text
                style={[
                  styles.tabLabel,
                  { color: tab === item.id ? theme.colors.accent : theme.colors.textDim },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  content: { flex: 1 },
  tabs: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  tabIcon: { fontSize: 18 },
  tabLabel: { fontSize: 10, marginTop: 2 },
});
