import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { getGeminiApiKey, setGeminiApiKey } from '../config';
import { useEnvironment } from '../hooks/useEnvironment';
import { MODEL_CATALOG } from '../llm/catalog';
import { useModelManager } from '../llm/manager';
import { deviceRamGb, recommendedModel } from '../llm/modelSelect';
import { useAppState } from '../state/appStore';
import { compassPoint } from '../utils/geo';
import { Badge, Body, Button, Card, Divider, Label, Title } from '../components/ui';
import { theme } from '../theme';
import type { EnvironmentSnapshot } from '../agent/types';

export function HomeScreen() {
  const env = useEnvironment();
  const manager = useModelManager();
  const app = useAppState();
  const recommended = recommendedModel();
  const [apiKey, setApiKey] = useState('');
  const [keySaved, setKeySaved] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);

  useEffect(() => {
    void getGeminiApiKey()
      .then(key => {
        if (key) setKeySaved(true);
      })
      .catch(err => setKeyError((err as Error).message));
  }, []);

  const targetState = manager.states[recommended.id]?.status ?? 'none';
  const heading = env?.headingDeg ?? null;
  const altitude = env?.gps?.altitudeM != null ? `${Math.round(env.gps.altitudeM)} m` : '---';
  const pressure = env?.pressureHpa != null ? `${Math.round(env.pressureHpa)}` : '---';
  const battery = env?.batteryPct ?? null;
  const daylight = daylightInfo(env);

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

      <Card style={styles.compassCard}>
        <View style={styles.compassLayout}>
          <CompassRose heading={heading} />
          <View style={styles.compassMeta}>
            <Label>Heading</Label>
            <Text style={styles.compassValue}>
              {heading != null ? `${Math.round(heading)}°` : 'No fix'}
            </Text>
            <Text style={styles.compassPoint}>
              {heading != null ? compassPoint(heading) : 'Compass warming up'}
            </Text>
            <View style={styles.compassPos}>
              <Text style={styles.compassPosText}>
                {env?.gps ? `${env.gps.lat.toFixed(4)}, ${env.gps.lon.toFixed(4)}` : 'Awaiting GPS lock'}
              </Text>
              {env?.gps?.accuracyM != null ? (
                <Text style={styles.compassPosHint}>±{Math.round(env.gps.accuracyM)} m accuracy</Text>
              ) : null}
            </View>
          </View>
        </View>
      </Card>

      <View style={styles.statGrid}>
        <Card style={styles.statCard}>
          <Label>Daylight</Label>
          <Text style={styles.statValue}>{daylight.text}</Text>
          <Meter fraction={daylight.fraction} color={daylight.fraction != null && daylight.fraction < 0.2 ? theme.colors.amber : theme.colors.accentStrong} />
          <Text style={styles.statHint}>Until sunset</Text>
        </Card>
        <Card style={styles.statCard}>
          <Label>Pressure</Label>
          <View style={styles.pressureRow}>
            <Text style={styles.statValue}>{pressure}</Text>
            <Text style={[styles.trendArrow, { color: trendColor(env?.pressureTrend) }]}>
              {trendArrow(env?.pressureTrend)}
            </Text>
          </View>
          <Text style={styles.statHint}>hPa · {env?.pressureTrend ?? 'unknown'}</Text>
        </Card>
        <Card style={styles.statCard}>
          <Label>Battery</Label>
          <Text style={styles.statValue}>
            {battery != null ? `${Math.round(battery)}%` : '---'}
            {env?.charging ? <Text style={styles.chargeBolt}> ⚡</Text> : null}
          </Text>
          <Meter
            fraction={battery != null ? battery / 100 : null}
            color={battery != null && battery < 20 ? theme.colors.red : theme.colors.accentStrong}
          />
          <Text style={styles.statHint}>{env?.charging ? 'Charging' : 'On battery'}</Text>
        </Card>
        <Card style={styles.statCard}>
          <Label>Altitude</Label>
          <Text style={styles.statValue}>{altitude}</Text>
          <Text style={styles.statHint}>GPS resolved</Text>
        </Card>
      </View>

      <Card style={styles.netCard}>
        <View style={styles.netRow}>
          <View
            style={[
              styles.netDot,
              { backgroundColor: env?.online ? theme.colors.blue : theme.colors.accentStrong },
            ]}
          />
          <View style={styles.flex1}>
            <Text style={styles.netTitle}>{env?.online ? 'Network online' : 'No signal'}</Text>
            <Text style={styles.netHint}>
              {env?.online
                ? 'Gemini Live is available — voice + camera assist ready.'
                : 'On-device Gemma agent is the active brain.'}
            </Text>
          </View>
          <Badge text={env?.online ? 'LIVE' : 'LOCAL'} color={env?.online ? theme.colors.blue : theme.colors.accentStrong} />
        </View>
      </Card>

      <Card>
        <Label>Mission Matrix</Label>
        <View style={styles.matrixRow}>
          <MetricBlock label="Checklists" value={String(Object.keys(app.checklists).length)} />
          <MetricBlock label="Journal" value={String(app.journal.length)} />
          <MetricBlock label="Contacts" value={String(app.contacts.length)} />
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
        {keyError ? <Body style={{ color: theme.colors.red }}>Could not save: {keyError}</Body> : null}
        <TextInput
          style={styles.input}
          value={apiKey}
          onChangeText={text => {
            setApiKey(text);
            if (keyError) setKeyError(null);
          }}
          placeholder="Paste API key"
          placeholderTextColor={theme.colors.textMute}
          secureTextEntry
          autoCapitalize="none"
        />
        <Button
          title="SAVE KEY"
          disabled={!apiKey.trim()}
          onPress={() => {
            void setGeminiApiKey(apiKey)
              .then(() => {
                setApiKey('');
                setKeySaved(true);
                setKeyError(null);
              })
              .catch(err => setKeyError((err as Error).message || 'Unknown error'));
          }}
        />
      </Card>
    </ScrollView>
  );
}

function CompassRose(props: { heading: number | null }) {
  // Rotate the cardinal ring by -heading so N points to true north; the fixed
  // triangle at the top of the tile is the direction the device faces.
  const rot = props.heading != null ? -props.heading : 0;
  return (
    <View style={styles.compassOuter}>
      <View style={styles.compassPointer} />
      <View style={[styles.compassRing, { transform: [{ rotate: `${rot}deg` }] }]}>
        <Text style={[styles.cardinal, styles.cardinalN]}>N</Text>
        <Text style={[styles.cardinal, styles.cardinalE]}>E</Text>
        <Text style={[styles.cardinal, styles.cardinalS]}>S</Text>
        <Text style={[styles.cardinal, styles.cardinalW]}>W</Text>
      </View>
      <View style={styles.compassCenter} />
    </View>
  );
}

function Meter(props: { fraction: number | null; color: string }) {
  const pct = props.fraction != null ? Math.max(0, Math.min(1, props.fraction)) : 0;
  return (
    <View style={styles.meterTrack}>
      <View style={[styles.meterFill, { width: `${pct * 100}%`, backgroundColor: props.color }]} />
    </View>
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

function daylightInfo(env: EnvironmentSnapshot | null): { text: string; fraction: number | null } {
  const d = env?.daylight;
  if (!d) return { text: 'Pending', fraction: null };
  if (d.minutesToSunset <= 0) return { text: 'Nightfall', fraction: 0 };
  const text = `${Math.floor(d.minutesToSunset / 60)}h ${Math.round(d.minutesToSunset % 60)}m`;
  const total = (new Date(d.sunsetIso).getTime() - new Date(d.sunriseIso).getTime()) / 60000;
  const fraction = total > 0 ? d.minutesToSunset / total : null;
  return { text, fraction };
}

function trendArrow(trend: EnvironmentSnapshot['pressureTrend'] | undefined): string {
  switch (trend) {
    case 'rising':
      return '↑';
    case 'falling':
      return '↓';
    case 'steady':
      return '→';
    default:
      return '·';
  }
}

function trendColor(trend: EnvironmentSnapshot['pressureTrend'] | undefined): string {
  if (trend === 'falling') return theme.colors.amber;
  if (trend === 'rising') return theme.colors.accentStrong;
  return theme.colors.textMute;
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
  compassCard: {
    backgroundColor: theme.colors.surface,
  },
  compassLayout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing(4),
  },
  compassMeta: {
    flex: 1,
  },
  compassValue: {
    color: theme.colors.text,
    fontSize: 40,
    fontWeight: '900',
    letterSpacing: -1,
  },
  compassPoint: {
    color: theme.colors.accent,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  compassPos: {
    marginTop: theme.spacing(3),
  },
  compassPosText: {
    color: theme.colors.textDim,
    fontFamily: theme.font.mono,
    fontSize: 12,
  },
  compassPosHint: {
    color: theme.colors.textMute,
    fontSize: 11,
    marginTop: 2,
  },
  compassOuter: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    backgroundColor: theme.colors.bgAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compassPointer: {
    position: 'absolute',
    top: 6,
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderBottomWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: theme.colors.accent,
    zIndex: 2,
  },
  compassRing: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardinal: {
    position: 'absolute',
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.textDim,
  },
  cardinalN: { top: 14, color: theme.colors.red },
  cardinalE: { right: 14 },
  cardinalS: { bottom: 14 },
  cardinalW: { left: 14 },
  compassCenter: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.accent,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing(3),
  },
  statCard: {
    width: '47%',
    marginBottom: 0,
    minHeight: 118,
    justifyContent: 'space-between',
  },
  statValue: {
    color: theme.colors.text,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  pressureRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: theme.spacing(2),
  },
  trendArrow: {
    fontSize: 22,
    fontWeight: '900',
  },
  chargeBolt: {
    color: theme.colors.accentStrong,
    fontSize: 16,
  },
  statHint: {
    color: theme.colors.textMute,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  meterTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.surfaceMax,
    overflow: 'hidden',
    marginVertical: theme.spacing(1),
  },
  meterFill: {
    height: '100%',
    borderRadius: 3,
  },
  netCard: {
    backgroundColor: theme.colors.surface,
    marginTop: theme.spacing(3),
  },
  netRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing(3),
  },
  netDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  netTitle: {
    color: theme.colors.text,
    fontSize: theme.font.size.md,
    fontWeight: '800',
  },
  netHint: {
    color: theme.colors.textDim,
    fontSize: 12,
    marginTop: 2,
  },
  matrixRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing(3),
    marginTop: theme.spacing(1),
  },
  metricBlock: {
    flex: 1,
    minWidth: 96,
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
