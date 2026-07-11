import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { getGeminiApiKey, setGeminiApiKey } from '../config';
import { useEnvironment } from '../hooks/useEnvironment';
import { MODEL_CATALOG } from '../llm/catalog';
import { useModelManager } from '../llm/manager';
import { deviceRamGb, recommendedModel } from '../llm/modelSelect';
import { useAppState } from '../state/appStore';
import { Badge, Body, Button, Card, Divider, Label, Title } from '../components/ui';
import { theme } from '../theme';

export function HomeScreen() {
  const env = useEnvironment();
  const manager = useModelManager();
  const app = useAppState();
  const recommended = recommendedModel();
  const [apiKey, setApiKey] = useState('');
  const [keySaved, setKeySaved] = useState(false);

  useEffect(() => {
    void getGeminiApiKey().then(key => {
      if (key) setKeySaved(true);
    });
  }, []);

  const targetState = manager.states[recommended.id]?.status ?? 'none';
  const daylight =
    env?.daylight && env.daylight.minutesToSunset > 0
      ? `${Math.floor(env.daylight.minutesToSunset / 60)}h ${Math.round(env.daylight.minutesToSunset % 60)}m`
      : env?.daylight
        ? 'Nightfall'
        : 'Pending';
  const heading = env?.headingDeg != null ? `${Math.round(env.headingDeg)} deg` : 'No fix';
  const altitude = env?.gps?.altitudeM != null ? `${Math.round(env.gps.altitudeM)} m` : '---';
  const pressure = env?.pressureHpa != null ? `${Math.round(env.pressureHpa)} hPa` : '---';
  const checklists = Object.keys(app.checklists).length;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.inner}>
      <Card style={styles.heroCard}>
        <Label>Current Operational Zone</Label>
        <Title style={styles.heroTitle}>{env?.online ? 'Cloud Assisted' : 'Local Mission Mode'}</Title>
        <Body style={styles.heroCopy}>
          One surface, two brains. Signal stays optional while the mission ledger keeps moving.
        </Body>
        <View style={styles.heroBadges}>
          <Badge text={env?.online ? 'LIVE LINK READY' : 'OFFLINE AUTONOMY'} color={env?.online ? theme.colors.blue : theme.colors.accentStrong} />
          <Badge text={`WAYPOINTS ${app.waypoints.length}`} color={theme.colors.accent} />
          <Badge text={`LOGS ${app.journal.length}`} color={theme.colors.textDim} />
        </View>
      </Card>

      <View style={styles.statGrid}>
        <Card style={styles.statCard}>
          <Label>Heading</Label>
          <Text style={styles.statValue}>{heading}</Text>
          <Text style={styles.statHint}>Compass bearing</Text>
        </Card>
        <Card style={styles.statCard}>
          <Label>Daylight</Label>
          <Text style={styles.statValue}>{daylight}</Text>
          <Text style={styles.statHint}>Until sunset</Text>
        </Card>
        <Card style={styles.statCard}>
          <Label>Altitude</Label>
          <Text style={styles.statValue}>{altitude}</Text>
          <Text style={styles.statHint}>GPS resolved</Text>
        </Card>
        <Card style={styles.statCard}>
          <Label>Pressure</Label>
          <Text style={styles.statValue}>{pressure}</Text>
          <Text style={styles.statHint}>{env?.pressureTrend ?? 'unknown'}</Text>
        </Card>
      </View>

      <Card>
        <Label>Mission Matrix</Label>
        <View style={styles.matrixRow}>
          <MetricBlock label="Checklists" value={String(checklists)} />
          <MetricBlock label="Journal" value={String(app.journal.length)} />
          <MetricBlock label="Contacts" value={String(app.contacts.length)} />
          <MetricBlock label="Battery" value={env?.batteryPct != null ? `${Math.round(env.batteryPct)}%` : '---'} />
        </View>
      </Card>

      <Card>
        <Label>On-device Brain</Label>
        <Title style={styles.sectionTitle}>Gemma readiness</Title>
        <Body>
          Device RAM {deviceRamGb().toFixed(1)} GB. Recommended tier: {recommended.name} {recommended.quant}.
        </Body>
        <Divider />
        {MODEL_CATALOG.map(model => {
          const state = manager.states[model.id];
          const isRecommended = model.id === recommended.id;
          const status =
            state?.status === 'ready'
              ? 'READY'
              : state?.status === 'downloading'
                ? `${Math.round((state?.progress ?? 0) * 100)}%`
                : 'NOT INSTALLED';
          return (
            <View key={model.id} style={styles.modelRow}>
              <View style={styles.flex1}>
                <Text style={styles.modelName}>
                  {model.name} {model.quant}
                </Text>
                <View style={styles.badges}>
                  {isRecommended && <Badge text="RECOMMENDED" color={theme.colors.accent} />}
                  <Badge
                    text={status}
                    color={state?.status === 'ready' ? theme.colors.accentStrong : theme.colors.textDim}
                  />
                </View>
              </View>
              {state?.status === 'none' && (
                <Button title="GET" onPress={() => void manager.download(model)} />
              )}
              {state?.status === 'downloading' && (
                <Button title="STOP" kind="ghost" onPress={() => manager.cancel(model.id)} />
              )}
            </View>
          );
        })}
        {targetState === 'none' ? (
          <View style={styles.actionRow}>
            <Button title="DOWNLOAD RECOMMENDED" onPress={() => void manager.download(recommended)} style={styles.flex1} />
          </View>
        ) : null}
      </Card>

      <Card>
        <Label>Live Session Access</Label>
        <Title style={styles.sectionTitle}>Gemini key</Title>
        {keySaved && !apiKey ? <Body style={{ color: theme.colors.accent }}>Configured and ready.</Body> : null}
        <TextInput
          style={styles.input}
          value={apiKey}
          onChangeText={setApiKey}
          placeholder="Paste API key"
          placeholderTextColor={theme.colors.textMute}
          secureTextEntry
          autoCapitalize="none"
        />
        <Button
          title="SAVE KEY"
          disabled={!apiKey.trim()}
          onPress={() => {
            void setGeminiApiKey(apiKey).then(() => {
              setApiKey('');
              setKeySaved(true);
            });
          }}
        />
      </Card>
    </ScrollView>
  );
}

function MetricBlock(props: { label: string; value: string }) {
  return (
    <View style={styles.metricBlock}>
      <Text style={styles.metricValue}>{props.value}</Text>
      <Text style={styles.metricLabel}>{props.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.bg },
  inner: { padding: theme.spacing(4), paddingBottom: theme.spacing(8) },
  heroCard: {
    backgroundColor: theme.colors.surface,
    borderColor: `${theme.colors.accent}25`,
  },
  heroTitle: {
    fontSize: theme.font.size.xxl,
    lineHeight: 38,
    marginBottom: theme.spacing(2),
  },
  heroCopy: {
    color: theme.colors.textDim,
    maxWidth: 320,
  },
  heroBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing(2),
    marginTop: theme.spacing(3),
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing(3),
  },
  statCard: {
    width: '47%',
    marginBottom: 0,
    minHeight: 112,
    justifyContent: 'space-between',
  },
  statValue: {
    color: theme.colors.text,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  statHint: {
    color: theme.colors.textMute,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  matrixRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing(3),
    marginTop: theme.spacing(1),
  },
  metricBlock: {
    flex: 1,
    minWidth: 120,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    padding: theme.spacing(3),
  },
  metricValue: {
    color: theme.colors.accent,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  metricLabel: {
    color: theme.colors.textMute,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: theme.spacing(1),
    textTransform: 'uppercase',
  },
  sectionTitle: {
    fontSize: theme.font.size.xl,
    marginBottom: theme.spacing(1.5),
  },
  modelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing(2),
    marginBottom: theme.spacing(3),
  },
  modelName: {
    color: theme.colors.text,
    fontSize: theme.font.size.md,
    fontWeight: '700',
  },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing(1.5), marginTop: theme.spacing(1) },
  actionRow: {
    marginTop: theme.spacing(1),
  },
  flex1: { flex: 1 },
  input: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.borderSoft,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    color: theme.colors.text,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(3),
    marginVertical: theme.spacing(3),
    fontSize: theme.font.size.sm,
  },
});
